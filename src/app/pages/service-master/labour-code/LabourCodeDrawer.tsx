import {
  Dialog,
  DialogPanel,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/solid";
import { Controller, useForm } from "react-hook-form";
import { Fragment, useEffect, useState } from "react";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import { Listbox } from "@/components/shared/form/StyledListbox";
import { Button, Input } from "@/components/ui";
import { Get, toasterrormsg } from "@/ApiHelper";
import { statusOptions } from "../shared/constants";
import {
  labourCategoryOptions,
  labourDepartmentOptions,
  labourRateTypeOptions,
  labourTaxOptions,
  labourUnitOptions,
  labourVehicleTypeOptions,
  LabourCode,
} from "./data";

interface LabourCodeDrawerProps {
  isOpen: boolean;
  close: () => void;
  labourCode: LabourCode | null;
  onSave: (labourCode: LabourCode) => void;
}

export function LabourCodeDrawer({
  isOpen,
  close,
  labourCode,
  onSave,
}: LabourCodeDrawerProps) {
  const isEdit = Boolean(labourCode?.id);
  const [checking, setChecking] = useState(false);
  const [nextLabourId, setNextLabourId] = useState("");

  // Create drawer khulte hi next Labour ID (preview) lao
  useEffect(() => {
    if (!isOpen || isEdit) return;
    (async () => {
      try {
        const financialYearId = localStorage.getItem("financialYearId") || "";
        if (!financialYearId) {
          toasterrormsg(
            "Financial Year not found. Please select a company year.",
          );
          return;
        }
        const response = await Get(
          "master/labourcode/next-no",
          { financialYearId },
          false,
        );
        if (response.data?.success) {
          setNextLabourId(response.data.data?.labourId || "");
        }
      } catch (error) {
        toasterrormsg("Something went wrong while generating the labour ID.");
      }
    })();
  }, [isOpen, isEdit]);
  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<LabourCode>({
    values: labourCode ?? undefined,
  });

  const handleClose = () => {
    reset();
    clearErrors();
    close();
  };

  // ---- Labour Code company me unique ho ----
  const checkCodeUnique = async (code: string) => {
    if (!code) return true;
    setChecking(true);
    try {
      const response = await Get("master/labourcode/list", {}, false);
      if (response.data?.success) {
        const allItems: any[] = response.data.data || [];
        const isTaken = allItems.some(
          (item) =>
            item.labourCode?.trim().toLowerCase() ===
              code.trim().toLowerCase() &&
            String(item.labourCodeId) !== String(labourCode?.id || ""),
        );
        return !isTaken;
      }
      return true;
    } catch (error) {
      return true; // fail-open on client check; server will still validate
    } finally {
      setChecking(false);
    }
  };

  const onSubmit = async (data: LabourCode) => {
    const isUnique = await checkCodeUnique(data.labourCode);

    if (!isUnique) {
      setError("labourCode", {
        type: "manual",
        message: "Labour code already exists. Please enter a different code.",
      });
      return;
    }

    onSave({
      ...data,
      labourCode: data.labourCode.trim(),
      labourName: data.labourName.trim(),
      hsnCode: data.hsnCode.trim(),
      id: labourCode?.id || "",
      labourId: isEdit ? labourCode?.labourId || "" : nextLabourId,
    });
    handleClose();
  };

  // Listbox ko ek hi pattern me render karne ke liye helper
  const renderCombobox = (
    name:
      | "labourCategory"
      | "department"
      | "labourUnit"
      | "rateType"
      | "taxPercent",
    label: string,
    placeholder: string,
    options: { id: string; label: string }[],
    requiredMsg: string,
  ) => (
    <Controller
      control={control}
      name={name}
      rules={{ required: requiredMsg }}
      render={({ field: { value, onChange } }) => (
        <Combobox
          data={options}
          value={options.find((item) => item.id === value) || null}
          onChange={(item: { id: string; label: string } | null) =>
            onChange(item?.id ?? "")
          }
          label={label}
          placeholder={placeholder}
          displayField="label"
          error={errors[name]?.message as string | undefined}
        />
      )}
    />
  );

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-100" onClose={handleClose}>
        <TransitionChild
          as="div"
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
          className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm transition-opacity dark:bg-black/40"
        />

        <TransitionChild
          as={DialogPanel}
          enter="ease-out transform-gpu transition-transform duration-200"
          enterFrom="translate-x-full"
          enterTo="translate-x-0"
          leave="ease-in transform-gpu transition-transform duration-200"
          leaveFrom="translate-x-0"
          leaveTo="translate-x-full"
          className="dark:bg-dark-700 fixed top-0 right-0 flex h-full w-full max-w-md transform-gpu flex-col bg-white transition-transform duration-200"
        >
          {/* Header */}
          <div className="dark:border-dark-500 bg-primary-600 flex items-center justify-between border-b border-gray-200 px-4 py-4 sm:px-5">
            <h3 className="dark:text-dark-50 text-lg font-semibold text-white">
              {isEdit ? "Edit Labour Code" : "Create Labour Code"}
            </h3>
            <Button
              onClick={handleClose}
              variant="flat"
              isIcon
              className="size-6 rounded-full text-white"
            >
              <XMarkIcon className="size-4.5" />
            </Button>
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex grow flex-col overflow-hidden"
          >
            <div className="hide-scrollbar grow space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
              {/* Labour ID (auto) - sirf edit me */}
              {/* Labour ID (FY wala, auto) */}
              <Input
                label="Labour ID"
                value={isEdit ? labourCode?.labourId || "" : nextLabourId}
                placeholder="Auto generated"
                readOnly
                disabled
              />

              {/* Labour Code */}
              <Input
                {...register("labourCode", {
                  required: "Labour Code is required",
                  onChange: () => clearErrors("labourCode"),
                })}
                label="Labour Code"
                placeholder="Enter labour code (unique)"
                error={errors.labourCode?.message}
                disabled={checking}
              />
              {/* HSN Code */}
              <Input
                {...register("hsnCode", {
                  required: "HSN Code is required",
                  pattern: {
                    value: /^\d{4}(\d{2})?(\d{2})?$/,
                    message: "HSN Code 4, 6 ya 8 digits ka hona chahiye",
                  },
                })}
                label="HSN Code"
                placeholder="Enter HSN code"
                error={errors.hsnCode?.message}
              />
              {/* Labour Name */}
              <Input
                {...register("labourName", {
                  required: "Labour Name is required",
                })}
                label="Labour Name"
                placeholder="Enter labour name"
                error={errors.labourName?.message}
              />

              {renderCombobox(
                "labourCategory",
                "Labour Category",
                "Select category",
                labourCategoryOptions,
                "Labour category is required",
              )}

              {renderCombobox(
                "department",
                "Department",
                "Select department",
                labourDepartmentOptions,
                "Department is required",
              )}
              {/* Vehicle Type (multiple checkbox) */}
              <Controller
                control={control}
                name="vehicleTypes"
                rules={{
                  validate: (v) =>
                    (v && v.length > 0) || "Select at least one vehicle type",
                }}
                render={({ field: { value, onChange } }) => (
                  <div>
                    <p className="dark:text-dark-100 mb-2 text-sm font-medium text-gray-700">
                      Vehicle Type
                    </p>
                    <div className="flex flex-wrap gap-x-6 gap-y-2">
                      {labourVehicleTypeOptions.map((opt) => {
                        const selected = (value || []).includes(opt.id);
                        return (
                          <label
                            key={opt.id}
                            className="dark:text-dark-100 flex cursor-pointer items-center gap-2 text-sm text-gray-800"
                          >
                            <input
                              type="checkbox"
                              className="size-4 cursor-pointer rounded border-gray-300"
                              checked={selected}
                              onChange={() =>
                                onChange(
                                  selected
                                    ? (value || []).filter(
                                        (v: string) => v !== opt.id,
                                      )
                                    : [...(value || []), opt.id],
                                )
                              }
                            />
                            {opt.label}
                          </label>
                        );
                      })}
                    </div>
                    {errors.vehicleTypes?.message && (
                      <p className="mt-1 text-xs text-red-500">
                        {errors.vehicleTypes.message as string}
                      </p>
                    )}
                  </div>
                )}
              />

              {renderCombobox(
                "labourUnit",
                "Labour Unit",
                "Select unit",
                labourUnitOptions,
                "Labour unit is required",
              )}
              {renderCombobox(
                "rateType",
                "Rate Type",
                "Select rate type",
                labourRateTypeOptions,
                "Rate type is required",
              )}
              {/* Labour Charge */}
              <Input
                {...register("labourCharge", {
                  required: "Labour Charge is required",
                  validate: (v) =>
                    (!isNaN(Number(v)) && Number(v) >= 0) ||
                    "Labour Charge must be 0 or more",
                })}
                type="number"
                min={0}
                step="0.01"
                label="Labour Charge (₹)"
                placeholder="Enter labour charge"
                error={errors.labourCharge?.message}
              />
              {renderCombobox(
                "taxPercent",
                "Tax",
                "Select tax",
                labourTaxOptions,
                "Tax is required",
              )}

              {/* Status */}
              <Controller
                control={control}
                name="status"
                rules={{ required: "Status is required" }}
                render={({ field: { value, onChange } }) => (
                  <Combobox
                    data={statusOptions}
                    value={
                      statusOptions.find((item) => item.id === value) || null
                    }
                    onChange={(item: { id: string; label: string } | null) =>
                      onChange(item?.id ?? "")
                    }
                    label="Status"
                    placeholder="Select status"
                    displayField="label"
                    error={errors.status?.message}
                  />
                )}
              />
            </div>

            {/* Footer */}
            <div className="dark:border-dark-500 flex justify-end gap-3 border-t border-gray-200 px-4 py-4 sm:px-5">
              <Button type="button" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="submit" color="primary" disabled={checking}>
                {checking ? "Checking..." : isEdit ? "Update" : "Create"}
              </Button>
            </div>
          </form>
        </TransitionChild>
      </Dialog>
    </Transition>
  );
}
