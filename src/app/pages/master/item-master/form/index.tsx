import { ChevronLeftIcon, PlusIcon } from "@heroicons/react/20/solid";
import { useEffect, useMemo, useState, useRef } from "react";
import { Controller, useForm } from "react-hook-form";
import { useNavigate, useParams, useSearchParams } from "react-router";

import { Page } from "@/components/shared/Page";
import { Listbox } from "@/components/shared/form/StyledListbox";
import { Button, Card, Input, Switch } from "@/components/ui";
import { taxSlabOptions } from "../../shared/constants";
import { Get, Post, Put, toastsuccessmsg, toasterrormsg } from "@/ApiHelper";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import { useUnsavedChanges } from "@/app/contexts/unsavedChanges/context";
import { ItemCategoryDrawer } from "../iteam-category/CategoryDrawer";
import type { ItemCategory } from "../iteam-category/data";
import { LocationDrawer } from "../location-master/LocationDrawer"; // file ka naam/path check kar lena
import type { Location } from "../location-master/data";
import { UomDrawer } from "../unit-uom/UomDrawer.tsx"; // file rename kiya ho to "../unit-uom/UomDrawer"
import type { Uom } from "../unit-uom/data";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { ItemGroupDrawer } from "../iteam-group/CategoryDrawer.tsx"; // path/file name check karo
import type { ItemGroup } from "../iteam-group/data";
import { SubGroupDrawer } from "../sub-group/SubgroupDrawer.tsx"; // path/file name check karo
import type { SubGroup } from "../sub-group/data";
import { MultiSelect } from "@/components/shared/form/MultiSelect";
import { SetItemsDrawer, type SetChildRow } from "./SetItemsDrawer";


const STATIC_SET_UNIT_ID = "-1";
const STATIC_SET_UNIT_LABEL = "Set";
interface ItemMasterFormValues {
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
  setChildItems: SetChildRow[];
  minQty: string;
  maxQty: string;
  // purchasePrice: string;
  // actualPurchasePrice: string;
  // salesPrice: string;
  // mrp: string;
  barcodeType: "manual" | "generate";
  barcode: string;
  status: string;
}

const emptyFormValues: ItemMasterFormValues = {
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
  setChildItems: [],
  stockValue: "",
  thickness: "",
  length: "",
  width: "",
  weight: "",
  stockMapping: false,
  minQty: "",
  maxQty: "",
  // purchasePrice: "",
  // actualPurchasePrice: "",
  // salesPrice: "",
  // mrp: "",
  barcodeType: "manual",
  barcode: "",
  status: "active",
};

interface OptionItem {
  id: string;
  label: string;
}
interface CategoryOptionItem extends OptionItem {
  itemCodeType: string;
}
// Group ke saath uski category bhi rakhni hai filtering ke liye
interface GroupOptionItem extends OptionItem {
  itemCategoryId: string;
  groupId: string; // asli main group id
  subGroupId: string; // sub group select kiya ho to uski id, warna ""
}
function AddMasterButton({
  title,
  onClick,
}: {
  title: string;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      color="primary"
      variant="outlined"
      title={title}
      onClick={onClick}
      className="mt-[26px] flex h-10 w-10 shrink-0 items-center justify-center p-0"
    >
      <PlusIcon className="size-5" />
    </Button>
  );
}

function AddGroupMenu({
  onAddGroup,
  onAddSubGroup,
}: {
  onAddGroup: () => void;
  onAddSubGroup: () => void;
}) {
  return (
    <Menu as="div" className="relative mt-[26px] shrink-0">
      <MenuButton
        as={Button}
        type="button"
        color="primary"
        variant="outlined"
        title="Add Group / Sub Group"
        className="flex h-10 w-10 items-center justify-center p-0"
      >
        <PlusIcon className="size-5" />
      </MenuButton>
      <MenuItems className="dark:bg-dark-700 dark:border-dark-500 absolute right-0 z-20 mt-1 w-40 rounded-md border border-gray-200 bg-white py-1 shadow-lg focus:outline-none">
        <MenuItem>
          <button
            type="button"
            onClick={onAddGroup}
            className="dark:text-dark-100 dark:data-focus:bg-dark-600 block w-full px-3 py-2 text-left text-sm text-gray-700 data-focus:bg-gray-100"
          >
            Add Group
          </button>
        </MenuItem>
        <MenuItem>
          <button
            type="button"
            onClick={onAddSubGroup}
            className="dark:text-dark-100 dark:data-focus:bg-dark-600 block w-full px-3 py-2 text-left text-sm text-gray-700 data-focus:bg-gray-100"
          >
            Add Sub Group
          </button>
        </MenuItem>
      </MenuItems>
    </Menu>
  );
}
export default function ItemMasterFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const isEdit = Boolean(id);
;
const [searchParams] = useSearchParams();
const mode = searchParams.get("mode"); // "set" | "normal"
const isSetItemMode = mode === "set";
  const [categoryOptions, setCategoryOptions] = useState<CategoryOptionItem[]>(
    [],
  );
  const [itemCodeLocked, setItemCodeLocked] = useState(false); // auto category me true
  const [loadingCode, setLoadingCode] = useState(false);
  const codeRequestRef = useRef(0); // purane (late aaye) response ko ignore karne ke liye
  const [allGroupOptions, setAllGroupOptions] = useState<GroupOptionItem[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingGroups, setLoadingGroups] = useState(true);
  // const [generatingBarcode, setGeneratingBarcode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [locationOptions, setLocationOptions] = useState<OptionItem[]>([]);
  const [loadingLocations, setLoadingLocations] = useState(true);
  const [categoryDrawerOpen, setCategoryDrawerOpen] = useState(false);
  const [locationDrawerOpen, setLocationDrawerOpen] = useState(false);
  const [uomDrawerOpen, setUomDrawerOpen] = useState(false);
  const [uomOptions, setUomOptions] = useState<OptionItem[]>([]);
  const [loadingUoms, setLoadingUoms] = useState(true);
  const [groupDrawerOpen, setGroupDrawerOpen] = useState(false);
  const [subGroupDrawerOpen, setSubGroupDrawerOpen] = useState(false);
  const [setItemOptions, setSetItemOptions] = useState<
    { id: string; name: string }[]
  >([]);
  const [editSetMode, setEditSetMode] = useState(false);
  const [loadingSetItems, setLoadingSetItems] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    setValue,
      getValues, 
    watch,
    reset,
    clearErrors,
    formState: { errors, isDirty },
  } = useForm<ItemMasterFormValues>({
    defaultValues: emptyFormValues,
  });

  const { setDirty, requestNavigation } = useUnsavedChanges();

  const isSavingRef = useRef(false);

  useEffect(() => {
    setDirty(isDirty);

    return () => {
      setDirty(false);
    };
  }, [isDirty, setDirty]);

  const [setDrawerOpen, setSetDrawerOpen] = useState(false);
  const setChildItems = watch("setChildItems")
  const stockMapping = watch("stockMapping");
  // const barcodeType = watch("barcodeType");
  const selectedCategoryId = watch("itemCategoryId");
  // const selectedUnitId = watch("unitId");
const isSetMode = isSetItemMode || editSetMode;



const unitOptions = isSetMode
  ? [{ id: STATIC_SET_UNIT_ID, label: STATIC_SET_UNIT_LABEL }]
  : uomOptions;
  // ---- Item Category — dynamic from Item Category master ----
  // ---- Item Category: dynamic from Item Category master ----
  // ---- Unit / UOM: dynamic from UOM master ----
const fetchUoms = async (): Promise<OptionItem[]> => {
  try {
    setLoadingUoms(true);
    // 👇 sirf active UOMs
    const res = await Get("master/uom/list?status=active", {}, false);
    const list = res?.data?.data || [];
    const mapped: OptionItem[] = list.map((u: any) => ({
      id: String(u.uomId),
      label: u.uomName,
    }));

    // Normal mode me "Set" option nahi dikhega
    setUomOptions(mapped);
    return mapped;
  } catch (err) {
    toasterrormsg("Failed to load units");
    return [];
  } finally {
    setLoadingUoms(false);
  }
};
const fetchSetItems = async () => {
  try {
    setLoadingSetItems(true);
    const excludeParam = isEdit && id ? `?excludeItemId=${id}` : "";
    const res = await Get(`master/itemmaster/set-items${excludeParam}`, {}, false);
    const list = res?.data?.data || [];
    setSetItemOptions(
      list
        .filter((i: any) => String(i.itemType || "normal").toLowerCase() !== "set")
        .map((i: any) => ({
          id: String(i.itemId),
          name: `${i.itemCode} - ${i.itemName}`,
        })),
    );
  } catch (err) {
    toasterrormsg("Failed to load set items");
  } finally {
    setLoadingSetItems(false);
  }
};

useEffect(() => {
  if (isSetMode) fetchSetItems();
}, [isSetMode]);

useEffect(() => {
  fetchUoms();
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, []);
// useEffect(() => {
//   if (isEdit && selectedUnitId === "SET") {
//     setUomOptions((prev) =>
//       prev.some((o) => o.id === "SET")
//         ? prev
//         : [...prev, { id: "SET", label: "Set" }],
//     );
//   }
// }, [isEdit, selectedUnitId]);
  // Drawer se naya UOM save hone par: create -> list refresh -> auto select
  const handleSaveUom = async (uom: Uom) => {
    try {
      const companyId = localStorage.getItem("companyId") || "";
      const payload = {
        uomName: uom.uomName,
        status: uom.status,
        createdBy: Number(companyId),
        createdType: "Super Admin",
      };

      const res = await Post("master/uom/create", payload, false);

      if (res?.data?.status === 400 || res?.data?.success === false) {
        toasterrormsg(extractErrorMessage(res, "Something went wrong."));
        return;
      }

      toastsuccessmsg(extractErrorMessage(res, "Unit created successfully"));

      const list = await fetchUoms();
      const created = list.find(
        (u) =>
          u.label?.trim().toLowerCase() === uom.uomName.trim().toLowerCase(),
      );

      if (created) {
        setValue("unitId", created.id, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
    } catch (err: any) {
      toasterrormsg(
        extractErrorMessage(
          err?.response,
          "Something went wrong. Please try again.",
        ),
      );
    }
  };
const fetchCategories = async (): Promise<CategoryOptionItem[]> => {
  try {
    setLoadingCategories(true);
    // 👇 sirf active categories
    const res = await Get("master/itemcategory/list?status=active", {}, false);
    const list = res?.data?.data || [];
    const mapped: CategoryOptionItem[] = list.map((c: any) => ({
      id: String(c.itemCategoryId),
      label: c.categoryName,
      itemCodeType: c.itemCodeType || "manual",
    }));
    setCategoryOptions(mapped);
    return mapped;
  } catch (err) {
    toasterrormsg("Failed to load item categories");
    return [];
  } finally {
    setLoadingCategories(false);
  }
};

  useEffect(() => {
    fetchCategories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Drawer se naya category save hone par: create -> list refresh -> auto select
  const handleSaveCategory = async (cat: ItemCategory) => {
    try {
      const companyId = localStorage.getItem("companyId") || "";

      // Sirf Joi schema ke allowed fields
      const payload = {
        categoryName: cat.categoryName,
        status: cat.status,
        itemCodeType: cat.itemCodeType,
        prefix: cat.prefix,
        suffix: cat.suffix,
        serialNo: cat.serialNo,
        createdBy: Number(companyId),
        createdType: "Super Admin",
      };

      const res = await Post("master/itemcategory/create", payload, false);

      if (res?.data?.status === 400 || res?.data?.success === false) {
        toasterrormsg(extractErrorMessage(res, "Something went wrong."));
        return;
      }

      toastsuccessmsg(
        extractErrorMessage(res, "Item category created successfully"),
      );

      const list = await fetchCategories();
      const created = list.find(
        (c) =>
          c.label?.trim().toLowerCase() ===
          cat.categoryName.trim().toLowerCase(),
      );

      if (created) {
        setValue("itemCategoryId", created.id, {
          shouldValidate: true,
          shouldDirty: true,
        });
        setValue("groupId", "", { shouldValidate: false });
        clearErrors("groupId");
        handleCategoryCodeChange(created.id);
      }
    } catch (err: any) {
      toasterrormsg(
        extractErrorMessage(
          err?.response,
          "Something went wrong. Please try again.",
        ),
      );
    }
  };

  // ---- Group — dynamic from Item Group master (poori list, category ke saath) ----
  // useEffect(() => {
  //   (async () => {
  //     try {
  //       setLoadingGroups(true);
  //       const res = await Get("master/itemgroup/list", {}, false);
  //       const list = res?.data?.data || [];
  //       setAllGroupOptions(
  //         list.map((g: any) => ({
  //           id: String(g.itemGroupId),
  //           label: g.groupName,
  //           itemCategoryId:
  //             g.itemCategoryId != null ? String(g.itemCategoryId) : "",
  //         })),
  //       );
  //     } catch (err) {
  //       toasterrormsg("Failed to load groups");
  //     } finally {
  //       setLoadingGroups(false);
  //     }
  //   })();
  // }, []);
  // ---- Group + Sub Group — main groups aur sub groups dono ----
  // ---- Group + Sub Group: main groups aur sub groups dono ----
 const fetchGroups = async (): Promise<GroupOptionItem[]> => {
  try {
    setLoadingGroups(true);
    const res = await Get("master/subgroup/parents", {}, false);
    const list = res?.data?.data || [];

    // 👇 sirf active groups/subgroups
    const mapped: GroupOptionItem[] = list
      .filter(
        (g: any) => String(g.status || "active").toLowerCase() === "active",
      )
      .map((g: any) => ({
        id: String(g.id), // "G-1" ya "S-3"
        label: g.label,
        itemCategoryId:
          g.itemCategoryId != null ? String(g.itemCategoryId) : "",
        groupId: String(g.groupId),
        subGroupId: g.parentSubGroupId ? String(g.parentSubGroupId) : "",
      }));

    setAllGroupOptions(mapped);
    return mapped;
  } catch (err) {
    toasterrormsg("Failed to load groups");
    return [];
  } finally {
    setLoadingGroups(false);
  }
};

  useEffect(() => {
    fetchGroups();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Drawer me category pehle se bhari dikhe, isliye prefill objects
  const groupDrawerValue = useMemo(
    () =>
      ({
        id: "",
        itemCategoryId: selectedCategoryId || "",
        groupName: "",
        status: "active",
      }) as ItemGroup,
    [selectedCategoryId],
  );

  const subGroupDrawerValue = useMemo(
    () =>
      ({
        id: "",
        itemCategoryId: selectedCategoryId || "",
        groupId: "",
        parentSubGroupId: "",
        subGroupName: "",
        status: "active",
      }) as SubGroup,
    [selectedCategoryId],
  );

  // Naya group/sub group banne ke baad list refresh + auto select
  const selectCreatedGroup = async (prefix: "G-" | "S-", name: string) => {
    const list = await fetchGroups();
    const target = name.trim().toLowerCase();
    const created = list.find(
      (g) =>
        g.id.startsWith(prefix) &&
        g.label?.trim().toLowerCase().includes(target),
    );
    if (!created) return;

    // Drawer me alag category choose hui ho to form ki category bhi badlo
    if (created.itemCategoryId !== selectedCategoryId) {
      setValue("itemCategoryId", created.itemCategoryId, {
        shouldValidate: true,
        shouldDirty: true,
      });
      handleCategoryCodeChange(created.itemCategoryId);
    }
    setValue("groupId", created.id, {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  const handleSaveGroup = async (g: ItemGroup) => {
    try {
      const companyId = localStorage.getItem("companyId") || "";
      const res = await Post(
        "master/itemgroup/create",
        {
          itemCategoryId: Number(g.itemCategoryId),
          groupName: g.groupName,
          status: g.status,
          createdBy: Number(companyId),
          createdType: "Super Admin",
        },
        false,
      );
      if (res?.data?.status === 400 || res?.data?.success === false) {
        toasterrormsg(extractErrorMessage(res, "Something went wrong."));
        return;
      }
      toastsuccessmsg(extractErrorMessage(res, "Group created successfully"));
      await selectCreatedGroup("G-", g.groupName);
    } catch (err: any) {
      toasterrormsg(
        extractErrorMessage(
          err?.response,
          "Something went wrong. Please try again.",
        ),
      );
    }
  };

  const handleSaveSubGroup = async (s: SubGroup) => {
    try {
      const companyId = localStorage.getItem("companyId") || "";
      const res = await Post(
        "master/subgroup/create",
        {
          itemCategoryId: Number(s.itemCategoryId),
          groupId: Number(s.groupId),
          parentSubGroupId: s.parentSubGroupId
            ? Number(s.parentSubGroupId)
            : null,
          subGroupName: s.subGroupName,
          status: s.status,
          createdBy: Number(companyId),
          createdType: "Super Admin",
        },
        false,
      );
      if (res?.data?.status === 400 || res?.data?.success === false) {
        toasterrormsg(extractErrorMessage(res, "Something went wrong."));
        return;
      }
      toastsuccessmsg(
        extractErrorMessage(res, "Sub group created successfully"),
      );
      await selectCreatedGroup("S-", s.subGroupName);
    } catch (err: any) {
      toasterrormsg(
        extractErrorMessage(
          err?.response,
          "Something went wrong. Please try again.",
        ),
      );
    }
  };
  // ---- Location — dynamic from Location Master ----
  // ---- Location: dynamic from Location Master ----
const fetchLocations = async (): Promise<OptionItem[]> => {
  try {
    setLoadingLocations(true);
    const res = await Get("master/location/list", {}, false);
    const list = res?.data?.data || [];

    // 👇 sirf active locations
    const mapped: OptionItem[] = list
      .filter(
        (location: any) =>
          String(location.status || "").toLowerCase() === "active",
      )
      .map((location: any) => ({
        id: String(location.locationId),
        label: location.locationName,
      }));

    setLocationOptions(mapped);
    return mapped;
  } catch (err) {
    toasterrormsg("Failed to load locations");
    return [];
  } finally {
    setLoadingLocations(false);
  }
};

  useEffect(() => {
    fetchLocations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Drawer se naya location save hone par: create -> list refresh -> auto select
  const handleSaveLocation = async (loc: Location) => {
    try {
      // Spread mat karo, sirf zaroori fields bhejo
      const companyId = localStorage.getItem("companyId") || "";

      const payload = {
        locationCode: loc.locationCode,
        locationName: loc.locationName,
        status: loc.status,
        createdBy: Number(companyId),
        createdType: "Super Admin",
      };

      const res = await Post("master/location/create", payload, false);

      if (res?.data?.status === 400 || res?.data?.success === false) {
        toasterrormsg(extractErrorMessage(res, "Something went wrong."));
        return;
      }

      toastsuccessmsg(
        extractErrorMessage(res, "Location created successfully"),
      );

      const list = await fetchLocations();
      const created = list.find(
        (l) =>
          l.label?.trim().toLowerCase() ===
          loc.locationName.trim().toLowerCase(),
      );

      if (created) {
        setValue("itemLocation", created.id, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
    } catch (err: any) {
      toasterrormsg(
        extractErrorMessage(
          err?.response,
          "Something went wrong. Please try again.",
        ),
      );
    }
  };

  // ---- Selected category ke hisab se groups filter ----
  const filteredGroupOptions = useMemo(() => {
    if (!selectedCategoryId) return [];
    return allGroupOptions.filter(
      (g) => g.itemCategoryId === selectedCategoryId,
    );
  }, [allGroupOptions, selectedCategoryId]);
// useEffect(() => {
//   if (isSetItemMode && !isEdit) {
//     setValue("unitId", "SET", { shouldValidate: true });
//   }
//   // eslint-disable-next-line react-hooks/exhaustive-deps
// }, [isSetItemMode, isEdit]);
  // ---- Edit mode: existing item load karo ----
  useEffect(() => {
    if (isEdit && id) {
      (async () => {
        try {
          const res = await Get(`master/itemmaster/${id}`, {}, false);
          const item = res?.data?.data || res?.data;
          if (!item) return;

          reset({
            itemCode: item.itemCode || "",
            itemName: item.itemName || "",
            shortName: item.shortName || "",
            hsnCode: item.hsnCode || "",
            itemLocation: item.itemLocation || "",
            itemCategoryId: item.itemCategoryId
              ? String(item.itemCategoryId)
              : "",
            groupId: item.subGroupId
              ? `S-${item.subGroupId}`
              : item.groupId
                ? `G-${item.groupId}`
                : "",

        unitId: item.unitId != null ? String(item.unitId) : "",
            setChildItems: Array.isArray(item.setChildItems)
              ? item.setChildItems.map((c: any) => ({
                  itemId: String(c.itemId),
                  qty: Number(c.qty) || 1,
                }))
              : [],
            taxSlab: item.taxSlab || "",
            openingStock:
              item.openingStock != null ? String(item.openingStock) : "",
            stockValue: item.stockValue != null ? String(item.stockValue) : "",
            thickness: item.thickness != null ? String(item.thickness) : "",
            length: item.length != null ? String(item.length) : "",
            width: item.width != null ? String(item.width) : "",
            weight: item.weight != null ? String(item.weight) : "",
            stockMapping: Boolean(item.stockMapping),
            minQty: item.minQty != null ? String(item.minQty) : "",
            maxQty: item.maxQty != null ? String(item.maxQty) : "",
            // purchasePrice:
            //   item.purchasePrice != null ? String(item.purchasePrice) : "",
            // actualPurchasePrice:
            //   item.actualPurchasePrice != null
            //     ? String(item.actualPurchasePrice)
            //     : "",
            // salesPrice: item.salesPrice != null ? String(item.salesPrice) : "",
            // mrp: item.mrp != null ? String(item.mrp) : "",
            barcodeType: item.barcodeType || "manual",
            barcode: item.barcode || "",
            status: item.status || "active",
          });
          setEditSetMode(String(item.itemType || "").toLowerCase() === "set");
        } catch (err) {
          toasterrormsg("Failed to load item details");
        }
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isEdit, reset]);

  // ---- Barcode type switch — generate karte hi API call ----
  // const handleBarcodeTypeChange = async (type: "manual" | "generate") => {
  //   setValue("barcodeType", type, {
  //     shouldValidate: true,
  //     shouldDirty: true,
  //   });

  //   if (type === "generate") {
  //     setGeneratingBarcode(true);

  //     try {
  //       const res = await Get("master/itemmaster/generate-barcode", {}, false);

  //       const nextBarcode = res?.data?.data?.barcode || "";

  //       setValue("barcode", nextBarcode, {
  //         shouldValidate: true,
  //         shouldDirty: true,
  //       });
  //     } catch (err) {
  //       toasterrormsg("Failed to generate barcode");
  //     } finally {
  //       setGeneratingBarcode(false);
  //     }
  //   } else {
  //     setValue("barcode", "", {
  //       shouldValidate: true,
  //       shouldDirty: true,
  //     });

  //     clearErrors("barcode");
  //   }
  // };
  // ---- Category select hone par item code laao (sirf Create me) ----
  const handleCategoryCodeChange = async (categoryId: string) => {
    if (isEdit) return;

    const wasLocked = itemCodeLocked;
    const requestId = ++codeRequestRef.current;
    setLoadingCode(true);

    try {
      const res = await Get(
        `master/itemmaster/next-code/${categoryId}`,
        {},
        false,
      );
      if (requestId !== codeRequestRef.current) return; // naya category select ho chuka

      const info = res?.data?.data;

      if (info?.itemCodeType === "auto") {
        setItemCodeLocked(true);
        setValue("itemCode", info.itemCode || "", {
          shouldValidate: true,
          shouldDirty: true,
        });
      } else {
        setItemCodeLocked(false);
        // Auto se Manual me aaye to purana auto code hatao. User ka khud ka typed code na chhedo.
        if (wasLocked) {
          setValue("itemCode", "", { shouldDirty: true });
        }
        clearErrors("itemCode");
      }
    } catch (err) {
      if (requestId !== codeRequestRef.current) return;
      setItemCodeLocked(false);
      toasterrormsg("Failed to load item code");
    } finally {
      if (requestId === codeRequestRef.current) setLoadingCode(false);
    }
  };
  const extractErrorMessage = (res: any, fallback: string): string => {
    const data = res?.data ?? res;
    if (data?.message && typeof data.message === "string") return data.message;
    if (data?.error && typeof data.error === "string") return data.error;
    return fallback;
  };

  // const onSubmit = async (data: ItemMasterFormValues) => {
  //   try {
  //     isSavingRef.current = true;
  //     setSubmitting(true);

  //     const payload = {
  //       ...data,
  //       itemCategoryId: Number(data.itemCategoryId),
  //       groupId: Number(data.groupId),
  //       minQty: data.stockMapping ? data.minQty : null,
  //       maxQty: data.stockMapping ? data.maxQty : null,
  //       thickness: data.thickness ? Number(data.thickness) : null,
  //       length: data.length ? Number(data.length) : null,
  //       width: data.width ? Number(data.width) : null,
  //       weight: data.weight ? Number(data.weight) : null,
  //     };

  //     let res;

  //     if (isEdit && id) {
  //       res = await Put(
  //         "master/itemmaster/update",
  //         {
  //           itemId: Number(id),
  //           ...payload,
  //         },
  //         false,
  //       );

  //       if (res?.data?.status === 400 || res?.data?.success === false) {
  //         isSavingRef.current = false;
  //         toasterrormsg(extractErrorMessage(res, "Something went wrong."));
  //         return;
  //       }

  //       toastsuccessmsg(extractErrorMessage(res, "Item updated successfully"));
  //     } else {
  //       // ===== companyId localStorage se, createdType default "Super Admin" ===== 👈 add
  //       const companyId = localStorage.getItem("companyId") || "";

  //       const createPayload = {
  //         ...payload,
  //         createdBy: Number(companyId),
  //         createdType: "Super Admin",
  //       };

  //       res = await Post("master/itemmaster/create", createPayload, false);

  //       if (res?.data?.status === 400 || res?.data?.success === false) {
  //         isSavingRef.current = false;
  //         toasterrormsg(extractErrorMessage(res, "Something went wrong."));
  //         return;
  //       }

  //       toastsuccessmsg(extractErrorMessage(res, "Item created successfully"));
  //     }

  //     reset(data);
  //     setDirty(false);

  //     setTimeout(() => {
  //       isSavingRef.current = false;
  //       navigate("/master/item-master");
  //     }, 0);
  //   } catch (err: any) {
  //     isSavingRef.current = false;
  //     toasterrormsg(
  //       extractErrorMessage(
  //         err?.response,
  //         "Something went wrong. Please try again.",
  //       ),
  //     );
  //   } finally {
  //     setSubmitting(false);
  //   }
  // };

const onSubmit = async (data: ItemMasterFormValues) => {
  try {
    isSavingRef.current = true;
    setSubmitting(true);

    // Barcode temporarily disabled, isliye backend ko mat bhejo
    const formData: Partial<ItemMasterFormValues> = { ...data };
    delete formData.barcodeType;
    delete formData.barcode;

    // "G-1" / "S-3" ko decode karke asli groupId + subGroupId nikalo
    const selectedGroup = allGroupOptions.find((g) => g.id === data.groupId);

    // ---- Set item decide: mode=set (ya edit me itemType=set) ya unitId = static -1 ----
    const isSetPayload =
      isSetMode || data.unitId === STATIC_SET_UNIT_ID;

    if (isSetPayload && (data.setChildItems || []).length === 0) {
      toasterrormsg("Please add at least one set item");
      setSetDrawerOpen(true);
      isSavingRef.current = false;
      setSubmitting(false);
      return;
    }

    const payload = {
      ...formData,
      itemType: isSetPayload ? "set" : "normal",
      unitId: isSetPayload ? Number(STATIC_SET_UNIT_ID) : Number(data.unitId),
      unit: isSetPayload ? STATIC_SET_UNIT_LABEL : undefined,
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
      setChildItems: isSetPayload
        ? (data.setChildItems || []).map((c) => ({
            itemId: Number(c.itemId),
            qty: Number(c.qty),
          }))
        : [],
    };

    let res;

    if (isEdit && id) {
      res = await Put(
        "master/itemmaster/update",
        {
          itemId: Number(id),
          ...payload,
        },
        false,
      );

      if (res?.data?.status === 400 || res?.data?.success === false) {
        isSavingRef.current = false;
        toasterrormsg(extractErrorMessage(res, "Something went wrong."));
        return;
      }

      toastsuccessmsg(extractErrorMessage(res, "Item updated successfully"));
    } else {
      // ===== companyId localStorage se, createdType default "Super Admin" =====
      const companyId = localStorage.getItem("companyId") || "";

      const createPayload = {
        ...payload,
        createdBy: Number(companyId),
        createdType: "Super Admin",
      };

      res = await Post("master/itemmaster/create", createPayload, false);

      if (res?.data?.status === 400 || res?.data?.success === false) {
        isSavingRef.current = false;
        toasterrormsg(extractErrorMessage(res, "Something went wrong."));
        return;
      }

      toastsuccessmsg(extractErrorMessage(res, "Item created successfully"));
    }

    reset(data);
    setDirty(false);

    setTimeout(() => {
      isSavingRef.current = false;
      navigate("/master/item-master");
    }, 0);
  } catch (err: any) {
    isSavingRef.current = false;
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
    <Page title={isEdit ? "Edit Item" : "Create Item"}>
      <div className="transition-content w-full px-(--margin-x) pb-8">
        <div className="flex items-center justify-between py-5 lg:py-6">
          <h2 className="dark:text-dark-50 text-primary border-primary border-b-4 text-xl font-bold tracking-wide lg:text-2xl">
            {isEdit ? "Edit Item Master" : "Create Item Master"}
          </h2>
          <Button
            type="button"
            color="primary"
            variant="outlined"
            onClick={() => {
              requestNavigation(() => {
                navigate("/master/item-master");
              });
            }}
            title="Back"
            className="flex h-10 w-10 items-center justify-center p-0"
          >
            <ChevronLeftIcon className="size-5" />
          </Button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          <Card className="space-y-6 p-4 sm:p-6">
            <section>
              <h3 className="dark:text-dark-100 mb-4 text-lg font-medium text-gray-800">
                Basic Information
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <Controller
                      control={control}
                      name="itemCategoryId"
                      rules={{ required: "Item category is required" }}
                      render={({ field: { value, onChange } }) => (
                        <Combobox
                          data={categoryOptions}
                          value={
                            categoryOptions.find((item) => item.id === value) ||
                            null
                          }
                          onChange={(item: any) => {
                            onChange(item.id);
                            setValue("groupId", "", { shouldValidate: false });
                            clearErrors("groupId");
                            handleCategoryCodeChange(item.id);
                          }}
                          label="Item Category"
                          placeholder={
                            loadingCategories
                              ? "Loading..."
                              : "Select item category"
                          }
                          displayField="label"
                          error={errors.itemCategoryId?.message}
                          searchFields={["label"]}
                        />
                      )}
                    />
                  </div>
                  <AddMasterButton
                    title="Add Item Category"
                    onClick={() => setCategoryDrawerOpen(true)}
                  />
                </div>
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <Controller
                      control={control}
                      name="groupId"
                      rules={{ required: "Group is required" }}
                      render={({ field: { value, onChange } }) => (
                        <Combobox
                          data={filteredGroupOptions}
                          value={
                            filteredGroupOptions.find(
                              (item) => item.id === value,
                            ) || null
                          }
                          onChange={(item: any) => onChange(item.id)}
                          label="Group"
                          placeholder={
                            !selectedCategoryId
                              ? "Select item category first"
                              : loadingGroups
                                ? "Loading..."
                                : filteredGroupOptions.length === 0
                                  ? "No groups in this category"
                                  : "Select group"
                          }
                          displayField="label"
                          error={errors.groupId?.message}
                          searchFields={["label"]}
                          disabled={!selectedCategoryId || loadingGroups}
                        />
                      )}
                    />
                  </div>
                  <AddGroupMenu
                    onAddGroup={() => setGroupDrawerOpen(true)}
                    onAddSubGroup={() => setSubGroupDrawerOpen(true)}
                  />
                </div>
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

                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <Controller
                      control={control}
                      name="itemLocation"
                      rules={{ required: "Item location is required" }}
                      render={({ field: { value, onChange } }) => (
                        <Combobox
                          data={locationOptions}
                          value={
                            locationOptions.find((item) => item.id === value) ||
                            null
                          }
                          onChange={(item: any) => onChange(item?.id || "")}
                          label="Item Location"
                          placeholder={
                            loadingLocations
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
                  </div>
                  <AddMasterButton
                    title="Add Location"
                    onClick={() => setLocationDrawerOpen(true)}
                  />
                </div>

                {/* Item Category — dynamic */}

                {/* Group — sirf selected category ke groups, category select na ho to disabled */}

                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <Controller
                      control={control}
                      name="unitId"
                      rules={{ required: "Unit is required" }}
                      render={({ field: { value, onChange } }) => (
                        <Combobox
                         data={unitOptions}
value={unitOptions.find((item) => item.id === value) || null}
                         onChange={(item: any) => {
  const newUnit = item?.id || "";
  onChange(newUnit);
  if (newUnit === STATIC_SET_UNIT_ID) {
    setSetDrawerOpen(true);
  } else {
    setValue("setChildItems", [], { shouldDirty: true });
  }
}}
                          label="Unit / UOM"
                          placeholder={
                            loadingUoms ? "Loading..." : "Select unit"
                          }
                          displayField="label"
                          error={errors.unitId?.message}
                          searchFields={["label"]}
                        />
                      )}
                    />
                  </div>
                                    {!isSetMode && (
                    <AddMasterButton
                      title="Add Unit"
                      onClick={() => setUomDrawerOpen(true)}
                    />
                  )}
                </div>
           {isSetMode && (
  <div className="sm:col-span-2 lg:col-span-3">
    <div className="flex items-center gap-3">
      <Button
        type="button"
        color="primary"
        variant="outlined"
        onClick={() => setSetDrawerOpen(true)}
      >
        Set Items ({(setChildItems || []).length})
      </Button>
      {errors.setChildItems?.message && (
        <p className="text-xs text-red-500">
          {errors.setChildItems.message as string}
        </p>
      )}
    </div>
  </div>
)}
{!isSetMode && (
  <>
                <Input
                  {...register("thickness", {
                    min: {
                      value: 0,
                      message: "Thickness cannot be negative",
                    },
                  })}
                  label="Thickness (mm)"
                  type="number"
                  step="any"
                  placeholder="Enter thickness "
                  error={errors.thickness?.message}
                />

                <Input
                  {...register("length", {
                    min: {
                      value: 0,
                      message: "Length cannot be negative",
                    },
                  })}
                  label="Length (mm)"
                  type="number"
                  step="any"
                  placeholder="Enter length "
                  error={errors.length?.message}
                />

                <Input
                  {...register("width", {
                    min: {
                      value: 0,
                      message: "Width cannot be negative",
                    },
                  })}
                  label="Width (mm)"
                  type="number"
                  step="any"
                  placeholder="Enter width "
                  error={errors.width?.message}
                />
                <Input
                  {...register("weight", {
                    min: {
                      value: 0,
                      message: "Weight cannot be negative",
                    },
                  })}
                  label="Weight (kg)"
                  type="number"
                  step="any"
                  placeholder="Enter weight "
                  error={errors.weight?.message}
                />
                  </>
)}
              </div>
            </section>
{!isSetMode && (
  <>
            <section>
              <h3 className="dark:text-dark-100 mb-4 text-lg font-medium text-gray-800">
                Tax & Stock
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Controller
                  control={control}
                  name="taxSlab"
                  rules={{ required: "Tax slab is required" }}
                  render={({ field: { value, onChange, ...rest } }) => (
                    <Listbox
                      data={taxSlabOptions}
                      value={
                        taxSlabOptions.find((item) => item.id === value) || null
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
                        required: stockMapping ? "Min qty is required" : false,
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
                        required: stockMapping ? "Max qty is required" : false,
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
              </div>
            </section>

            <div className="grid gap-4 sm:grid-cols-3">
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
  </>
)}
            {/* <section>
              <h3 className="dark:text-dark-100 mb-4 text-lg font-medium text-gray-800">
                Pricing
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Input
                  {...register("purchasePrice", {
                    required: "Purchase price is required",
                    min: { value: 0, message: "Purchase price cannot be negative" },
                  })}
                  label="Purchase Price"
                  type="number"
                  placeholder="Enter purchase price"
                  error={errors.purchasePrice?.message}
                />
                <Input
                  {...register("actualPurchasePrice", {
                    required: "Actual purchase price is required",
                    min: { value: 0, message: "Actual purchase price cannot be negative" },
                  })}
                  label="Actual Purchase Price"
                  type="number"
                  placeholder="Enter actual purchase price"
                  error={errors.actualPurchasePrice?.message}
                />
                <Input
                  {...register("salesPrice", {
                    required: "Sales price is required",
                    min: { value: 0, message: "Sales price cannot be negative" },
                  })}
                  label="Sales Price"
                  type="number"
                  placeholder="Enter sales price"
                  error={errors.salesPrice?.message}
                />
                <Input
                  {...register("mrp", {
                    required: "MRP is required",
                    min: { value: 0, message: "MRP cannot be negative" },
                  })}
                  label="MRP"
                  type="number"
                  placeholder="Enter MRP"
                  error={errors.mrp?.message}
                />
              </div>
            </section> */}

            {/* <section>
              <h3 className="dark:text-dark-100 mb-4 text-lg font-medium text-gray-800">
                Barcode Setup
              </h3>
              <div className="space-y-4">
                <div className="flex items-center gap-6">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                    <Radio
                      checked={barcodeType === "manual"}
                      onChange={() => handleBarcodeTypeChange("manual")}
                      className="text-primary-600 focus:ring-primary-500 dark:border-dark-400 size-4 border-gray-300"
                    />
                    Manually
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                    <Radio
                      checked={barcodeType === "generate"}
                      onChange={() => handleBarcodeTypeChange("generate")}
                      className="text-primary-600 focus:ring-primary-500 dark:border-dark-400 size-4 border-gray-300"
                    />
                    Generate Automatically
                  </label>
                </div>

                {barcodeType === "manual" ? (
                  <div className="max-w-md">
                    <Input
                      {...register("barcode", {
                        minLength: {
                          value: 4,
                          message: "Barcode must be at least 4 characters",
                        },
                        maxLength: {
                          value: 30,
                          message: "Barcode must not exceed 30 characters",
                        },
                        pattern: {
                          value: /^[A-Za-z0-9-]+$/,
                          message:
                            "Barcode can only contain letters, numbers, and hyphens",
                        },
                      })}
                      label="Barcode Number"
                      placeholder="Enter barcode manually (optional)"
                      error={errors.barcode?.message}
                    />
                  </div>
                ) : (
                  <div className="dark:border-dark-400 dark:bg-dark-700/50 max-w-md rounded-md border border-dashed border-gray-300 bg-gray-50/50 p-4">
                    <span className="text-xs font-semibold tracking-wider text-gray-400 uppercase dark:text-gray-500">
                      System Generated Unique Barcode
                    </span>
                    <p className="dark:text-dark-50 mt-1 font-mono text-lg font-bold text-gray-900">
                      {generatingBarcode
                        ? "Generating..."
                        : watch("barcode") || "—"}
                    </p>
                    <input type="hidden" {...register("barcode")} />
                  </div>
                )}
              </div>
            </section> */}

            <div className="dark:border-dark-500 flex justify-end gap-3 border-t border-gray-200 pt-4">
              <Button
                type="button"
                onClick={() => {
                  requestNavigation(() => {
                    navigate("/master/item-master");
                  });
                }}
              >
                Cancel
              </Button>
              <Button type="submit" color="primary" disabled={submitting}>
                {submitting
                  ? "Saving..."
                  : isEdit
                    ? "Update Item"
                    : "Create Item"}
              </Button>
            </div>
          </Card>
        </form>
        <ItemCategoryDrawer
          isOpen={categoryDrawerOpen}
          close={() => setCategoryDrawerOpen(false)}
          itemCategory={null}
          onSave={handleSaveCategory}
        />
        <LocationDrawer
          isOpen={locationDrawerOpen}
          close={() => setLocationDrawerOpen(false)}
          location={null}
          onSave={handleSaveLocation}
        />
        <UomDrawer
          isOpen={uomDrawerOpen}
          close={() => setUomDrawerOpen(false)}
          uom={null}
          onSave={handleSaveUom}
        />
        <ItemGroupDrawer
          isOpen={groupDrawerOpen}
          close={() => setGroupDrawerOpen(false)}
          itemGroup={groupDrawerValue}
          onSave={handleSaveGroup}
          categoryOptions={categoryOptions}
        />

        <SubGroupDrawer
          isOpen={subGroupDrawerOpen}
          close={() => setSubGroupDrawerOpen(false)}
          subGroup={subGroupDrawerValue}
          onSave={handleSaveSubGroup}
        />
        <SetItemsDrawer
          isOpen={setDrawerOpen}
          close={() => setSetDrawerOpen(false)}
          options={setItemOptions}
          loading={loadingSetItems}
          value={setChildItems || []}
          onSave={(rows) =>
            setValue("setChildItems", rows, { shouldDirty: true })
          }
        />
      </div>
    </Page>
  );
}
