import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  CheckIcon,
  ChevronLeftIcon,
  PencilSquareIcon as PencilSolid,
} from "@heroicons/react/20/solid";
import { TrashIcon } from "@heroicons/react/24/outline";

import { Page } from "@/components/shared/Page";
import { Button, Input, Radio } from "@/components/ui";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import {
  MultiSelect,
  MultiSelectOption,
} from "@/components/shared/form/MultiSelect";
import { DatePicker } from "@/components/shared/form/Datepicker";
import { Get, Post, toasterrormsg, toastsuccessmsg } from "@/ApiHelper";

const LIST_PATH = "/service-master/parts-issue";
const STORE_MANAGER_ROLE_ID = 16;

interface JobCardOption {
  id: number;
  jobCardNo: string;
}

interface ItemOption {
  id: number;
  itemId: number;
  itemCode: string;
  itemName: string;
  hsnCode?: string;
  unit?: string;
  maxQty?: number; // return me max qty
  itemLocation?: string;
  locationName?: string;
  itemCategory?: string;
}

interface StagedItem extends ItemOption {
  rowId: number;
  qty: number;
}

type ActionType = "issue" | "return";

const getToday = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const formatDateForApi = (date: Date) => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
};

const labelCls =
  "dark:text-dark-300 mb-1 block text-sm font-medium text-gray-700";
const smallLabelCls = "text-xs text-gray-500";

export function PartsIssueForm() {
  const navigate = useNavigate();

  const [actionType, setActionType] = useState<ActionType>("issue");
  const [issueNo, setIssueNo] = useState("");
  const [issueDate, setIssueDate] = useState<string>(getToday());

  const [jobCards, setJobCards] = useState<JobCardOption[]>([]);
  const [jobCardLoading, setJobCardLoading] = useState(false);
  const [selectedJobCard, setSelectedJobCard] = useState<JobCardOption | null>(
    null,
  );

  const [items, setItems] = useState<ItemOption[]>([]);
  const [itemLoading, setItemLoading] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ItemOption | null>(null);

  const [managers, setManagers] = useState<MultiSelectOption[]>([]);
  const [selectedManagers, setSelectedManagers] = useState<MultiSelectOption[]>(
    [],
  );

  const [qty, setQty] = useState<number | "">("");
  const [stagedItems, setStagedItems] = useState<StagedItem[]>([]);
  const [editingRowId, setEditingRowId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const requestType = actionType === "return" ? "Return" : "Issue";
  const idLabel = actionType === "return" ? "Return ID" : "Issue ID";
  const dateLabel = actionType === "return" ? "Return Date" : "Issue Date";

  /* ---------- next Issue / Return ID (preview) ---------- */
  const fetchNextIssueNo = async (): Promise<string> => {
    const financialYearId = localStorage.getItem("financialYearId");
    const res = await Get(
      "partsissue/next-issue-no",
      { financialYearId, requestType },
      false,
    );
    if (res?.data?.success) return res.data.data?.issueNo || "";
    throw new Error(res?.data?.message || "Failed to generate ID.");
  };

  useEffect(() => {
    fetchNextIssueNo()
      .then(setIssueNo)
      .catch(() => setIssueNo(""));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionType]);

  /* ---------- Job Cards ---------- */
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setJobCardLoading(true);
        const financialYearId = localStorage.getItem("financialYearId");
      const params: Record<string, any> = {
        _t: Date.now(),
        excludeStatus: "Closed",          // ← yeh add kiya
      };
        if (financialYearId) params.financialYearId = Number(financialYearId);

        const res = await Get("job-card/list", params, false);
        if (!mounted) return;
        if (res?.data?.success) {
          const list: any[] = Array.isArray(res.data.data) ? res.data.data : [];
          setJobCards(
            list.map((r) => ({
              id: Number(r.jobCardId),
              jobCardNo: r.jobCardNo,
            })),
          );
        } else {
          setJobCards([]);
        }
      } catch (e: any) {
        if (mounted) {
          setJobCards([]);
          toasterrormsg(
            e?.response?.data?.message || "Failed to load Job Cards",
          );
        }
      } finally {
        if (mounted) setJobCardLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  /* ---------- Items (item master) ---------- */
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setItemLoading(true);
        setItems([]);

        if (actionType === "return") {
          if (!selectedJobCard) return;
          const res = await Get(
            "partsissue/returnable-items",
            { jobCardId: selectedJobCard.id, _t: Date.now() },
            false,
          );
          if (!mounted) return;
          const list: any[] = res?.data?.success ? res.data.data || [] : [];
          setItems(
            list.map((r) => ({
              id: Number(r.itemId),
              itemId: Number(r.itemId),
              itemCode: r.itemCode,
              itemName: r.itemName,
              hsnCode: r.hsnCode ?? "",
              unit: r.unit ?? "",
              itemLocation: r.itemLocation ?? "",
              locationName: r.locationName ?? "",
              itemCategory: r.itemCategory ?? "",
              maxQty: Number(r.maxQty) || 0,
            })),
          );
          return;
        }

        const res = await Get(
          "master/itemmaster/list",
          { _t: Date.now() },
          false,
        );
        if (!mounted) return;
        const list: any[] =
          res?.data?.success && Array.isArray(res.data.data)
            ? res.data.data
            : [];
        setItems(
          list.map((r) => ({
            id: Number(r.itemId),
            itemId: Number(r.itemId),
            itemCode: r.itemCode,
            itemName: r.itemName,
            hsnCode: r.hsnCode ?? r.hsn ?? "",
            unit: r.unit ?? r.unitName ?? r.uom ?? "",
            itemLocation: r.itemLocation ?? "",
            locationName: r.locationName ?? "",
            itemCategory: r.itemCategory ?? r.categoryName ?? r.category ?? "",
          })),
        );
      } catch (e: any) {
        if (mounted) {
          setItems([]);
          toasterrormsg(e?.response?.data?.message || "Failed to load items");
        }
      } finally {
        if (mounted) setItemLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [actionType, selectedJobCard]);

  /* ---------- Store Managers (roleId 16) ---------- */
  useEffect(() => {
    (async () => {
      try {
        const res = await Get(
          "master/employee/list",
          { _t: Date.now() },
          false,
        );
        if (res?.data?.success) {
          const list: any[] = Array.isArray(res.data.data) ? res.data.data : [];
          setManagers(
            list
              .filter((r) => Number(r.roleId) === STORE_MANAGER_ROLE_ID)
              .map((r) => ({ id: String(r.employeeId), name: r.employeeName })),
          );
        }
      } catch (e) {
        setManagers([]);
      }
    })();
  }, []);

  /* ---------- handlers ---------- */
  const resetEntry = () => {
    setEditingRowId(null);
    setSelectedItem(null);
    setQty("");
  };

  const handleActionChange = (type: ActionType) => {
    if (type === actionType) return;
    setActionType(type);
    setSelectedJobCard(null);
    setStagedItems([]);
    resetEntry();
  };

  const handleJobCardChange = (jc: JobCardOption | null) => {
    setSelectedJobCard(jc);
    setStagedItems([]);
    resetEntry();
  };

  const handleItemChange = (item: ItemOption | null) => {
    setSelectedItem(item);
    if (editingRowId === null) setQty("");
  };

  const startEdit = (row: StagedItem) => {
    const item = items.find((i) => i.itemId === row.itemId) || row;
    setEditingRowId(row.rowId);
    setSelectedItem(item);
    setQty(row.qty);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleStageItem = () => {
    if (!selectedItem) {
      toasterrormsg("Please select an item");
      return;
    }
    if (qty === "" || Number(qty) <= 0) {
      toasterrormsg("Please enter a quantity greater than 0");
      return;
    }
    if (!Number.isInteger(Number(qty))) {
      toasterrormsg("Quantity must be a whole number");
      return;
    }
    const newQty = Number(qty);
    if (actionType === "return") {
      const max = selectedItem.maxQty ?? 0;
      const alreadyStaged = stagedItems
        .filter(
          (r) => r.itemId === selectedItem.itemId && r.rowId !== editingRowId,
        )
        .reduce((s, r) => s + r.qty, 0);
      if (newQty + alreadyStaged > max) {
        toasterrormsg(`Return qty cannot exceed issued qty (${max})`);
        return;
      }
    }
    /* edit mode */
    if (editingRowId !== null) {
      setStagedItems((prev) => {
        const other = prev.find(
          (r) => r.itemId === selectedItem.itemId && r.rowId !== editingRowId,
        );
        if (other) {
          return prev
            .filter((r) => r.rowId !== editingRowId)
            .map((r) =>
              r.rowId === other.rowId ? { ...r, qty: r.qty + newQty } : r,
            );
        }
        return prev.map((r) =>
          r.rowId === editingRowId
            ? { ...r, ...selectedItem, rowId: r.rowId, qty: newQty }
            : r,
        );
      });
      resetEntry();
      return;
    }

    /* add mode: same item to qty plus */
    setStagedItems((prev) => {
      const exists = prev.some((r) => r.itemId === selectedItem.itemId);
      if (exists) {
        return prev.map((r) =>
          r.itemId === selectedItem.itemId ? { ...r, qty: r.qty + newQty } : r,
        );
      }
      return [...prev, { ...selectedItem, rowId: Date.now(), qty: newQty }];
    });
    resetEntry();
  };

  const handleRemoveStaged = (rowId: number) => {
    setStagedItems((prev) => prev.filter((r) => r.rowId !== rowId));
    if (editingRowId === rowId) resetEntry();
  };

  const handleSaveAll = async () => {
    if (!selectedJobCard) {
      toasterrormsg("Please select a Job Card");
      return;
    }
    if (selectedManagers.length === 0) {
      toasterrormsg("Please select at least one Store Manager");
      return;
    }
    if (stagedItems.length === 0) {
      toasterrormsg("No items staged.");
      return;
    }

    try {
      setSaving(true);
      const financialYearId = localStorage.getItem("financialYearId");

      const payload = {
        requestType,
        issueDate,
        jobCardId: Number(selectedJobCard.id),
        financialYearId: financialYearId ? Number(financialYearId) : null,
        storeManagerIds: selectedManagers.map((m) => Number(m.id)),
        createdBy: Number(localStorage.getItem("companyId") || 0),
        createdType: "Super Admin",
        items: stagedItems.map((row) => ({
          itemId: Number(row.itemId),
          itemCode: row.itemCode || null,
          itemName: row.itemName || null,
          hsnCode: row.hsnCode || null,
          itemLocation: row.itemLocation || null,
          qty: Number(row.qty),
          unit: row.unit || null,
        })),
      };

      const res = await Post("partsissue/create", payload, false);
      if (res?.data?.success || res?.data?.status === 200) {
        toastsuccessmsg(
          `Parts ${actionType === "return" ? "returned" : "issued"} successfully`,
        );
        navigate(LIST_PATH);
      } else {
        toasterrormsg(res?.data?.message || "Failed to save parts issue");
      }
    } catch (e: any) {
      toasterrormsg(
        e?.response?.data?.message || e?.message || "Something went wrong",
      );
    } finally {
      setSaving(false);
    }
  };
  const returnQtyError = useMemo(() => {
    if (actionType !== "return" || !selectedItem || qty === "") return "";
    const max = selectedItem.maxQty ?? 0;
    const alreadyStaged = stagedItems
      .filter(
        (r) => r.itemId === selectedItem.itemId && r.rowId !== editingRowId,
      )
      .reduce((s, r) => s + r.qty, 0);
    const left = max - alreadyStaged;
    if (Number(qty) > left) return `Return qty cannot exceed ${left}`;
    return "";
  }, [actionType, selectedItem, qty, stagedItems, editingRowId]);
  const canStage = useMemo(
    () =>
      Boolean(
        selectedItem &&
        qty !== "" &&
        Number(qty) > 0 &&
        Number.isInteger(Number(qty)) &&
        !returnQtyError,
      ),
    [selectedItem, qty, returnQtyError],
  );

  const qtyLabel = actionType === "return" ? "Return Qty" : "Issue Qty";

  return (
    <Page title="Parts Issue / Return Entry">
      <div className="transition-content w-full pb-5">
        <div className="flex items-center justify-between px-5 py-5 lg:px-6 lg:py-6">
          <h2 className="text-primary dark:text-dark-50 text-xl font-bold tracking-wide">
            Parts Issue / Return Entry
          </h2>
          <Link to={LIST_PATH}>
            <Button color="primary" variant="outlined" className="gap-1">
              <ChevronLeftIcon className="size-5" /> Back
            </Button>
          </Link>
        </div>

        <div className="dark:border-dark-600 dark:bg-dark-800 mx-5 mb-6 rounded-xl border border-gray-200 bg-white p-5 lg:mx-6">
          {/* Issue / Return */}
          <div className="mb-4 flex gap-4">
            <label className="flex cursor-pointer items-center gap-2">
              <Radio
                name="actionType"
                checked={actionType === "issue"}
                onChange={() => handleActionChange("issue")}
              />
              <span className="text-sm font-medium">Issue</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <Radio
                name="actionType"
                checked={actionType === "return"}
                onChange={() => handleActionChange("return")}
              />
              <span className="text-sm font-medium">Return</span>
            </label>
          </div>

          {/* ROW 1: Issue ID / Date / Job Card / Store Manager */}
          <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className={labelCls}>{idLabel}</label>
              <Input
                value={issueNo}
                placeholder="Auto"
                disabled
                className="dark:bg-dark-700 bg-gray-50"
              />
            </div>

            <DatePicker
              label={dateLabel}
              value={issueDate}
              onChange={(selectedDates: Date[]) => {
                const picked = selectedDates?.[0];
                setIssueDate(picked ? formatDateForApi(picked) : "");
              }}
              placeholder="Select Date"
            />

            <Combobox
              data={jobCards}
              displayField="jobCardNo"
              value={selectedJobCard}
              onChange={handleJobCardChange}
              placeholder={
                jobCardLoading ? "Loading Job Cards..." : "Search Job Card"
              }
              label="Select Job Card"
              searchFields={["jobCardNo"]}
              disabled={jobCardLoading}
            />

            <div>
              <label className={labelCls}>Store Manager</label>
              <MultiSelect
                data={managers}
                value={selectedManagers}
                onChange={setSelectedManagers}
                placeholder="Select Store Manager"
              />
            </div>
          </div>

          {/* ROW 2: Item / Code / Name */}
          <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="md:col-span-1">
              <Combobox
                data={items}
                displayField="itemName"
                value={selectedItem}
                label="Select Item"
                onChange={handleItemChange}
                placeholder={
                  actionType === "return" && !selectedJobCard
                    ? "Select Job Card first"
                    : itemLoading
                      ? "Loading Items..."
                      : actionType === "return" && items.length === 0
                        ? "No issued items"
                        : "Search Item"
                }
                disabled={
                  itemLoading || (actionType === "return" && !selectedJobCard)
                }
              />
            </div>
            <div className="md:col-span-1">
              <label className={smallLabelCls}>Item Code</label>
              <Input value={selectedItem?.itemCode || ""} disabled />
            </div>
            <div className="md:col-span-2">
              <label className={smallLabelCls}>Item Name</label>
              <Input value={selectedItem?.itemName || ""} disabled />
            </div>
          </div>

          <hr className="dark:border-dark-600 my-6 border-gray-200" />

          {/* ROW 3: details + qty */}
          <div className="flex flex-wrap items-start gap-4 pb-6">
            <div className="min-w-[100px] flex-1">
              <label className={smallLabelCls}>HSN Code</label>
              <Input value={selectedItem?.hsnCode || ""} disabled />
            </div>
            <div className="min-w-[80px] flex-1">
              <label className={smallLabelCls}>Unit</label>
              <Input value={selectedItem?.unit || ""} disabled />
            </div>
            <div className="min-w-[120px] flex-1">
              <label className={smallLabelCls}>Item Location</label>
              <Input value={selectedItem?.locationName || ""} disabled />
            </div>
            <div className="min-w-[120px] flex-1">
              <label className={smallLabelCls}>Item Category</label>
              <Input value={selectedItem?.itemCategory || ""} disabled />
            </div>

            <div className="min-w-[110px] flex-1">
              <label className="text-primary-600 text-xs font-semibold">
                {qtyLabel}
              </label>
              <Input
                type="number"
                min={1}
                step={1}
                value={qty}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value === "") {
                    setQty("");
                    return;
                  }
                  const num = Number(value);
                  if (!Number.isFinite(num) || num < 0) return;
                  setQty(num);
                }}
                disabled={!selectedItem}
                placeholder="Enter Qty"
                className={
                  returnQtyError ? "border-error-500" : "border-primary-500"
                }
              />
              {actionType === "return" && selectedItem && (
                <p
                  className={`mt-1 text-xs ${
                    returnQtyError ? "text-red-600" : "text-gray-500"
                  }`}
                >
                  {returnQtyError || `Max: ${selectedItem.maxQty ?? 0}`}
                </p>
              )}
            </div>

            <div className="flex gap-2 pt-4">
              <Button
                color="primary"
                onClick={handleStageItem}
                disabled={!canStage}
                className="flex h-10 items-center justify-center gap-1 rounded-md px-3"
                title={editingRowId !== null ? "Update Item" : "Confirm Item"}
              >
                <CheckIcon className="size-5" />
                {editingRowId !== null && <span>Update</span>}
              </Button>
              {editingRowId !== null && (
                <Button
                  type="button"
                  variant="outlined"
                  onClick={resetEntry}
                  className="h-10 rounded-md px-3"
                >
                  Cancel
                </Button>
              )}
            </div>
          </div>

          {/* STAGED ITEMS */}
          <div className="dark:border-dark-600 mt-8 border-t border-gray-200 pt-6">
            <h3 className="mb-3 text-lg font-semibold text-gray-800 dark:text-gray-200">
              Staged Items
            </h3>

            <div className="dark:border-dark-600 max-h-80 overflow-auto rounded-lg border border-gray-200">
              <table className="dark:divide-dark-600 min-w-full divide-y divide-gray-200">
                <thead className="dark:bg-dark-700 sticky top-0 z-10 bg-gray-50">
                  <tr>
                    {[
                      "Item Code",
                      "Item Name",
                      "HSN Code",
                      "Unit",
                      "Location",
                      "Qty",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase"
                      >
                        {h}
                      </th>
                    ))}
                    <th className="px-4 py-3 text-center text-xs font-semibold uppercase">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="dark:divide-dark-600 dark:bg-dark-800 divide-y divide-gray-200 bg-white">
                  {stagedItems.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-gray-500"
                      >
                        No items staged yet. Select an item above and confirm.
                      </td>
                    </tr>
                  ) : (
                    stagedItems.map((row) => (
                      <tr key={row.rowId}>
                        <td className="px-4 py-3 text-sm">{row.itemCode}</td>
                        <td className="px-4 py-3 text-sm">{row.itemName}</td>
                        <td className="px-4 py-3 text-sm">
                          {row.hsnCode || "—"}
                        </td>
                        <td className="px-4 py-3 text-sm">{row.unit || "—"}</td>
                        <td className="px-4 py-3 text-sm">
                          {row.locationName || "—"}
                        </td>
                        <td className="text-primary-600 px-4 py-3 text-sm font-bold">
                          {row.qty}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex items-center justify-center gap-3">
                            <button
                              type="button"
                              onClick={() => startEdit(row)}
                              className="text-primary-600 hover:text-primary-700 cursor-pointer"
                              title="Edit"
                            >
                              <PencilSolid className="size-5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveStaged(row.rowId)}
                              className="text-primary-600 hover:text-primary-700 cursor-pointer"
                              title="Remove"
                            >
                              <TrashIcon className="size-5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {stagedItems.length > 0 && (
              <div className="mt-6 flex justify-end">
                <Button
                  color="primary"
                  onClick={handleSaveAll}
                  disabled={saving}
                  className="px-8"
                >
                  {saving
                    ? "Saving..."
                    : actionType === "return"
                      ? "Save All Returned Items"
                      : "Save All Issued Items"}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </Page>
  );
}
