import { Fragment, useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogPanel,
  DialogTitle,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { Controller, useForm } from "react-hook-form";

import { Button, Input, Switch } from "@/components/ui";
import { Listbox } from "@/components/shared/form/StyledListbox";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import { Get, Post, toastsuccessmsg, toasterrormsg } from "@/ApiHelper";
import { taxSlabOptions } from "../item-master/shared/constants";

interface ItemFormValues {
  itemCode: string;
  itemName: string;
  shortName: string;
  hsnCode: string;
  itemLocation: string;
  itemCategoryId: string;
  groupId: string;
  unitId: string;
  taxSlab: string;
  openingStock: string;
  stockValue: string;
  thickness: string;
  length: string;
  width: string;
  weight: string;
  stockMapping: boolean;
  minQty: string;
  maxQty: string;
  status: string;
}

const emptyValues: ItemFormValues = {
  itemCode: "",
  itemName: "",
  shortName: "",
  hsnCode: "",
  itemLocation: "",
  itemCategoryId: "",
  groupId: "",
  unitId: "",
  taxSlab: "",
  openingStock: "",
  stockValue: "",
  thickness: "",
  length: "",
  width: "",
  weight: "",
  stockMapping: false,
  minQty: "",
  maxQty: "",
  status: "active",
};

interface OptionItem {
  id: string;
  label: string;
}
interface GroupOptionItem extends OptionItem {
  itemCategoryId: string;
  groupId: string;
  subGroupId: string;
}

interface Props {
  isOpen: boolean;
  close: () => void;
  // Item create hone ke baad parent ko itemCode milega (list refresh wahi karega)
  onCreated: (itemCode: string) => void | Promise<void>;
}

const extractErrorMessage = (res: any, fallback: string): string => {
  const data = res?.data ?? res;
  if (data?.message && typeof data.message === "string") return data.message;
  if (data?.error && typeof data.error === "string") return data.error;
  return fallback;
};

export function ItemCreateDrawer({ isOpen, close, onCreated }: Props) {
  const [categoryOptions, setCategoryOptions] = useState<OptionItem[]>([]);
  const [allGroupOptions, setAllGroupOptions] = useState<GroupOptionItem[]>([]);
  const [locationOptions, setLocationOptions] = useState<OptionItem[]>([]);
  const [uomOptions, setUomOptions] = useState<OptionItem[]>([]);
  const [loadingMasters, setLoadingMasters] = useState(false);

  const [itemCodeLocked, setItemCodeLocked] = useState(false);
  const [loadingCode, setLoadingCode] = useState(false);
  const codeRequestRef = useRef(0);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    reset,
    clearErrors,
    formState: { errors },
  } = useForm<ItemFormValues>({ defaultValues: emptyValues });

  const stockMapping = watch("stockMapping");
  const selectedCategoryId = watch("itemCategoryId");

  const filteredGroupOptions = allGroupOptions.filter(
    (g) => selectedCategoryId && g.itemCategoryId === selectedCategoryId,
  );

  // Drawer khulte hi form reset + masters load
  useEffect(() => {
    if (!isOpen) return;

    reset(emptyValues);
    setItemCodeLocked(false);
    setLoadingCode(false);
    codeRequestRef.current += 1;

    const loadMasters = async () => {
      setLoadingMasters(true);
      try {
        const [catRes, groupRes, locRes, uomRes] = await Promise.all([
          Get("master/itemcategory/list", {}, false),
          Get("master/subgroup/parents", {}, false),
          Get("master/location/list", {}, false),
          Get("master/uom/list", {}, false),
        ]);

        setCategoryOptions(
          (catRes?.data?.data || []).map((c: any) => ({
            id: String(c.itemCategoryId),
            label: c.categoryName,
          })),
        );

        setAllGroupOptions(
          (groupRes?.data?.data || []).map((g: any) => ({
            id: String(g.id), // "G-1" ya "S-3"
            label: g.label,
            itemCategoryId:
              g.itemCategoryId != null ? String(g.itemCategoryId) : "",
            groupId: String(g.groupId),
            subGroupId: g.parentSubGroupId ? String(g.parentSubGroupId) : "",
          })),
        );

        setLocationOptions(
          (locRes?.data?.data || []).map((l: any) => ({
            id: String(l.locationId),
            label: l.locationName,
          })),
        );

        setUomOptions(
          (uomRes?.data?.data || []).map((u: any) => ({
            id: String(u.uomId),
            label: u.uomName,
          })),
        );
      } catch {
        toasterrormsg("Failed to load masters");
      } finally {
        setLoadingMasters(false);
      }
    };

    loadMasters();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Category select hone par item code laao
  const handleCategoryCodeChange = async (categoryId: string) => {
    const wasLocked = itemCodeLocked;
    const requestId = ++codeRequestRef.current;
    setLoadingCode(true);

    try {
      const res = await Get(
        `master/itemmaster/next-code/${categoryId}`,
        {},
        false,
      );
      if (requestId !== codeRequestRef.current) return;

      const info = res?.data?.data;

      if (info?.itemCodeType === "auto") {
        setItemCodeLocked(true);
        setValue("itemCode", info.itemCode || "", {
          shouldValidate: true,
          shouldDirty: true,
        });
      } else {
        setItemCodeLocked(false);
        if (wasLocked) setValue("itemCode", "", { shouldDirty: true });
        clearErrors("itemCode");
      }
    } catch {
      if (requestId !== codeRequestRef.current) return;
      setItemCodeLocked(false);
      toasterrormsg("Failed to load item code");
    } finally {
      if (requestId === codeRequestRef.current) setLoadingCode(false);
    }
  };

  const onSubmit = async (data: ItemFormValues) => {
    try {
      setSubmitting(true);

      const selectedGroup = allGroupOptions.find((g) => g.id === data.groupId);
      const companyId = localStorage.getItem("companyId") || "";

      const payload = {
        ...data,
        unitId: Number(data.unitId),
        itemCategoryId: Number(data.itemCategoryId),
        groupId: Number(selectedGroup?.groupId),
        subGroupId: selectedGroup?.subGroupId
          ? Number(selectedGroup.subGroupId)
          : null,
        openingStock: data.openingStock ? Number(data.openingStock) : 0,
        stockValue: data.stockValue ? Number(data.stockValue) : 0,
        minQty: data.stockMapping ? data.minQty : null,
        maxQty: data.stockMapping ? data.maxQty : null,
        thickness: data.thickness ? Number(data.thickness) : null,
        length: data.length ? Number(data.length) : null,
        width: data.width ? Number(data.width) : null,
        weight: data.weight ? Number(data.weight) : null,
        createdBy: Number(companyId),
        createdType: "Super Admin",
      };

      const res = await Post("master/itemmaster/create", payload, false);

      if (res?.data?.status === 400 || res?.data?.success === false) {
        toasterrormsg(extractErrorMessage(res, "Something went wrong."));
        return;
      }

      toastsuccessmsg(extractErrorMessage(res, "Item created successfully"));

      // Parent ko batao: list refresh karo (bina page refresh ke)
      await onCreated(data.itemCode);
      close();
    } catch (err: any) {
      toasterrormsg(
        extractErrorMessage(
          err?.response,
          "Something went wrong. Please try again.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-[110]" onClose={close}>
        <TransitionChild
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-gray-900/50 backdrop-blur transition-opacity dark:bg-black/40" />
        </TransitionChild>

        <TransitionChild
          as={Fragment}
          enter="ease-out transform-gpu transition-transform duration-300"
          enterFrom="translate-x-full"
          enterTo="translate-x-0"
          leave="ease-in transform-gpu transition-transform duration-300"
          leaveFrom="translate-x-0"
          leaveTo="translate-x-full"
        >
          <DialogPanel className="dark:bg-dark-800 fixed top-0 right-0 flex h-full w-full max-w-4xl transform-gpu flex-col bg-white transition-transform duration-300">
            {/* Header */}
        <div className="dark:border-dark-500 bg-primary-600 flex items-center justify-between border-b border-gray-200 px-4 py-4 sm:px-5">
              <DialogTitle
                as="h3"
                className="dark:text-dark-100 text-lg font-medium text-white"
              >
                Create Item
              </DialogTitle>
              <button
                type="button"
                onClick={close}
                className="dark:hover:bg-dark-600 rounded-md p-1.5 cursor-pointer"
              >
                <XMarkIcon className="size-5 text-white" />
              </button>
            </div>

            {/* Body */}
            <form
              id="bom-item-create-form"
              onSubmit={handleSubmit(onSubmit)}
              className="flex-1 space-y-6 overflow-y-auto p-6"
            >
              <section>
                <h4 className="dark:text-dark-100 mb-4 text-base font-medium text-gray-800">
                  Basic Information
                </h4>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Controller
                    control={control}
                    name="itemCategoryId"
                    rules={{ required: "Item category is required" }}
                    render={({ field: { value, onChange } }) => (
                      <Combobox
                        data={categoryOptions}
                        value={
                          categoryOptions.find((i) => i.id === value) || null
                        }
                        onChange={(item: any) => {
                          onChange(item.id);
                          setValue("groupId", "", { shouldValidate: false });
                          clearErrors("groupId");
                          handleCategoryCodeChange(item.id);
                        }}
                        label="Item Category"
                        placeholder={
                          loadingMasters ? "Loading..." : "Select item category"
                        }
                        displayField="label"
                        error={errors.itemCategoryId?.message}
                        searchFields={["label"]}
                      />
                    )}
                  />

                  <Controller
                    control={control}
                    name="groupId"
                    rules={{ required: "Group is required" }}
                    render={({ field: { value, onChange } }) => (
                      <Combobox
                        data={filteredGroupOptions}
                        value={
                          filteredGroupOptions.find((i) => i.id === value) ||
                          null
                        }
                        onChange={(item: any) => onChange(item.id)}
                        label="Group"
                        placeholder={
                          !selectedCategoryId
                            ? "Select item category first"
                            : loadingMasters
                              ? "Loading..."
                              : filteredGroupOptions.length === 0
                                ? "No groups in this category"
                                : "Select group"
                        }
                        displayField="label"
                        error={errors.groupId?.message}
                        searchFields={["label"]}
                        disabled={!selectedCategoryId || loadingMasters}
                      />
                    )}
                  />

                  <Input
                    {...register("itemCode", {
                      required: "Item code is required",
                      minLength: {
                        value: 2,
                        message: "Item code must be at least 2 characters",
                      },
                      maxLength: {
                        value: 30,
                        message: "Item code must not exceed 30 characters",
                      },
                    })}
                    label="Item Code"
                    placeholder={
                      loadingCode
                        ? "Loading code..."
                        : itemCodeLocked
                          ? "Auto generated"
                          : "Enter item code"
                    }
                    readOnly={itemCodeLocked}
                    className={
                      itemCodeLocked ? "cursor-not-allowed opacity-70" : ""
                    }
                    error={errors.itemCode?.message}
                  />

                  <Input
                    {...register("itemName", {
                      required: "Item name is required",
                      maxLength: {
                        value: 150,
                        message: "Item name must not exceed 150 characters",
                      },
                    })}
                    label="Item Name"
                    placeholder="Enter item name"
                    error={errors.itemName?.message}
                  />

                  <Input
                    {...register("shortName", {
                      required: "Short name is required",
                      maxLength: {
                        value: 50,
                        message: "Short name must not exceed 50 characters",
                      },
                    })}
                    label="Short Name"
                    placeholder="Enter short name"
                    error={errors.shortName?.message}
                  />

                  <Input
                    {...register("hsnCode", {
                      required: "HSN Code is required",
                      pattern: {
                        value: /^\d{4,24}$/,
                        message: "HSN Code must be 4 to 24 digits",
                      },
                    })}
                    label="HSN Code"
                    placeholder="Enter HSN Code"
                    error={errors.hsnCode?.message}
                  />

                  <Controller
                    control={control}
                    name="itemLocation"
                    rules={{ required: "Item location is required" }}
                    render={({ field: { value, onChange } }) => (
                      <Combobox
                        data={locationOptions}
                        value={
                          locationOptions.find((i) => i.id === value) || null
                        }
                        onChange={(item: any) => onChange(item?.id || "")}
                        label="Item Location"
                        placeholder={
                          loadingMasters
                            ? "Loading locations..."
                            : locationOptions.length === 0
                              ? "No locations available"
                              : "Select location"
                        }
                        displayField="label"
                        error={errors.itemLocation?.message}
                        searchFields={["label"]}
                      />
                    )}
                  />

                  <Controller
                    control={control}
                    name="unitId"
                    rules={{ required: "Unit is required" }}
                    render={({ field: { value, onChange } }) => (
                      <Combobox
                        data={uomOptions}
                        value={uomOptions.find((i) => i.id === value) || null}
                        onChange={(item: any) => onChange(item?.id || "")}
                        label="Unit / UOM"
                        placeholder={loadingMasters ? "Loading..." : "Select unit"}
                        displayField="label"
                        error={errors.unitId?.message}
                        searchFields={["label"]}
                      />
                    )}
                  />

                  <Input
                    {...register("thickness", {
                      min: { value: 0, message: "Thickness cannot be negative" },
                    })}
                    label="Thickness (mm)"
                    type="number"
                    step="any"
                    placeholder="Enter thickness"
                    error={errors.thickness?.message}
                  />

                  <Input
                    {...register("length", {
                      min: { value: 0, message: "Length cannot be negative" },
                    })}
                    label="Length (mm)"
                    type="number"
                    step="any"
                    placeholder="Enter length"
                    error={errors.length?.message}
                  />

                  <Input
                    {...register("width", {
                      min: { value: 0, message: "Width cannot be negative" },
                    })}
                    label="Width (mm)"
                    type="number"
                    step="any"
                    placeholder="Enter width"
                    error={errors.width?.message}
                  />

                  <Input
                    {...register("weight", {
                      min: { value: 0, message: "Weight cannot be negative" },
                    })}
                    label="Weight (kg)"
                    type="number"
                    step="any"
                    placeholder="Enter weight"
                    error={errors.weight?.message}
                  />
                </div>
              </section>

              <section>
                <h4 className="dark:text-dark-100 mb-4 text-base font-medium text-gray-800">
                  Tax & Stock
                </h4>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Controller
                    control={control}
                    name="taxSlab"
                    rules={{ required: "Tax slab is required" }}
                    render={({ field: { value, onChange, ...rest } }) => (
                      <Listbox
                        data={taxSlabOptions}
                        value={
                          taxSlabOptions.find((i) => i.id === value) || null
                        }
                        onChange={(item) => onChange(item.id)}
                        label="Tax Slab"
                        placeholder="Select tax slab"
                        displayField="label"
                        error={errors.taxSlab?.message}
                        {...rest}
                      />
                    )}
                  />

                  <Controller
                    control={control}
                    name="stockMapping"
                    render={({ field: { value, onChange } }) => (
                      <div className="flex items-end pb-2">
                        <Switch
                          checked={value}
                          onChange={(e) => onChange(e.target.checked)}
                          label="Stock Mapping"
                        />
                      </div>
                    )}
                  />

                  {stockMapping && (
                    <>
                      <Input
                        {...register("minQty", {
                          required: stockMapping
                            ? "Min qty is required"
                            : false,
                          min: {
                            value: 0,
                            message: "Min qty cannot be negative",
                          },
                        })}
                        label="Min Qty"
                        type="number"
                        placeholder="Min quantity"
                        error={errors.minQty?.message}
                      />
                      <Input
                        {...register("maxQty", {
                          required: stockMapping
                            ? "Max qty is required"
                            : false,
                          min: {
                            value: 0,
                            message: "Max qty cannot be negative",
                          },
                        })}
                        label="Max Qty"
                        type="number"
                        placeholder="Max quantity"
                        error={errors.maxQty?.message}
                      />
                    </>
                  )}

                  <Input
                    {...register("openingStock", {
                      min: {
                        value: 0,
                        message: "Opening stock cannot be negative",
                      },
                    })}
                    label="Opening Stock"
                    type="number"
                    step="any"
                    placeholder="Enter opening stock"
                    error={errors.openingStock?.message}
                  />

                  <Input
                    {...register("stockValue", {
                      min: {
                        value: 0,
                        message: "Stock value cannot be negative",
                      },
                    })}
                    label="Stock Value"
                    type="number"
                    step="any"
                    placeholder="Enter stock value"
                    error={errors.stockValue?.message}
                  />
                </div>
              </section>
            </form>

            {/* Footer */}
            <div className="dark:border-dark-500 dark:bg-dark-800 flex justify-end gap-3 border-t border-gray-200 bg-white px-6 py-4">
              <Button
                type="button"
                variant="outlined"
                color="secondary"
                onClick={close}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                form="bom-item-create-form"
                color="primary"
                disabled={submitting}
              >
                {submitting ? "Saving..." : "Create Item"}
              </Button>
            </div>
          </DialogPanel>
        </TransitionChild>
      </Dialog>
    </Transition>
  );
}