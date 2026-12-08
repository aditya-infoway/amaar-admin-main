import { Fragment, useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogPanel,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import { Link, useNavigate } from "react-router";
import {
  ChevronLeftIcon,
  CheckIcon,
  TrashIcon,
  EyeIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import {
  // Badge,
  Button,
  Checkbox,
  Input,
  // Radio,
  Table,
  TBody,
  Td,
  Th,
  THead,
  Tr,
} from "@/components/ui";
import { DatePicker } from "@/components/shared/form/Datepicker";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import { Get, Post, toasterrormsg, toastsuccessmsg } from "@/ApiHelper";
import { RfqItem } from "../data";

function SectionBlock({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="px-4 pt-4 sm:px-5">
        <h2 className="dark:text-dark-50 text-sm font-bold text-gray-800">
          {title}
        </h2>
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </div>
  );
}

function FieldLabel({
  children,
  required,
}: {
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <label className="input-label mb-1.5 block">
      <span className="input-label dark:text-dark-100 font-semibold text-gray-700">
        {children}
        {required && <span className="text-error ml-0.5">*</span>}
      </span>
    </label>
  );
}

export default function CreateRfqPage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [rfqNumber, setRfqNumber] = useState("");
  const [rfqDate, setRfqDate] = useState(new Date().toISOString().slice(0, 10));

  // Indent & Item States
  const [indentList, setIndentList] = useState<any[]>([]);
  const [selectedIndent, setSelectedIndent] = useState<any>(null);
  const [indentItems, setIndentItems] = useState<any[]>([]); // Allowed items from indent
  const [items, setItems] = useState<RfqItem[]>([]); // Confirmed items in table
  // Naya State Party Name ke liye
  const [indentPartyName, setIndentPartyName] = useState<string>("");
  const [vendorDrawerItem, setVendorDrawerItem] = useState<RfqItem | null>(
    null,
  );
  const [vendorDrawerOpen, setVendorDrawerOpen] = useState(false);
  // Add Item States
  const [addRow, setAddRow] = useState<any>({
    key: null,
    itemId: null,
    itemCode: "",
    itemName: "",
    hsn: "",
    unit: "",
    qty: "",
    gstPct: 0,
  });
  const [selectedSuppliersForItem, setSelectedSuppliersForItem] = useState<
    number[]
  >([]); // Multi-select for current item

  // Supplier States
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [supplierSearch, setSupplierSearch] = useState("");
  const [loadingSuppliers, setLoadingSuppliers] = useState(false);

  // 1. Fetch Dropdown Data (Indent & Suppliers)
  useEffect(() => {
    (async () => {
      try {
        const fyId = localStorage.getItem("financialYearId");
        // Fetch Indents
        const indRes = await Get(
          "indent/for-po",
          { financialYearId: fyId, forRfq: "true" },
          false,
        );
        if (indRes.data?.success) setIndentList(indRes.data.data || []);

        // Fetch Suppliers
        setLoadingSuppliers(true);
        const supRes = await Get("master/account/supplier/list", {}, false);
        if (supRes.data?.success) setSuppliers(supRes.data.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingSuppliers(false);
      }
    })();
  }, []);

  // 2. Fetch RFQ Number
  useEffect(() => {
    (async () => {
      try {
        const fyId = localStorage.getItem("financialYearId");
        const res = await Get(
          "rfq/next-rfq-no",
          { financialYearId: fyId },
          false,
        );
        if (res.data?.success) setRfqNumber(res.data.data?.rfqNumber || "");
      } catch (err) {
        console.error(err);
      }
    })();
  }, []);

  const handleIndentSelect = async (val: any) => {
    setSelectedIndent(val);
    setItems([]);
    setIndentItems([]);
    setIndentPartyName(val?.partyName || "");
    setAddRow({
      key: null,
      itemId: null,
      itemCode: "",
      itemName: "",
      hsn: "",
      unit: "",
      qty: "",
      gstPct: 0,
    });
    setSelectedSuppliersForItem([]);

    if (val) {
      try {
        const res = await Get(
          `purchase-order/indent-items/${val.indentId || val.id}`,
          {},
          false,
        );
        if (res.data?.success) {
          const mapped = (res.data.data || []).map((it: any) => ({
            ...it,
            id: it.id || Date.now() + Math.random(),
            itemId: Number(it.itemId),
            qty: Number(it.qty) || 0,
            gstPct: Number(it.gstPct || it.taxSlab) || 0,
          }));
          setIndentItems(mapped);
        }
      } catch (err) {
        toasterrormsg("Failed to load indent items");
      }
    }
  };

  const addCatalog = useMemo(() => {
    return indentItems.map((it) => ({
      key: it.id,
      itemId: it.itemId,
      itemCode: it.itemCode || "",
      itemName: it.itemName || it.item || "",
      hsnCode: it.hsn || it.hsnCode || "",
      unit: it.unit || "",
      qty: Number(it.qty) || 1,
      gstPct: Number(it.gstPct) || 0,
    }));
  }, [indentItems]);

  const addComboValue = useMemo(
    () => addCatalog.find((c) => c.key === addRow.key) || null,
    [addCatalog, addRow.key],
  );

  // 4. Handle Item Select in Dropdown
  const handleItemSelect = (selected: any) => {
    if (!selected) {
      setAddRow({
        key: null,
        itemId: null,
        itemCode: "",
        itemName: "",
        hsn: "",
        unit: "",
        qty: "",
        gstPct: 0,
      });
      setSelectedSuppliersForItem([]);
      return;
    }
    setAddRow({
      key: selected.key,
      itemId: selected.itemId,
      itemCode: selected.itemCode,
      itemName: selected.itemName,
      hsn: selected.hsnCode,
      unit: selected.unit,
      qty: String(selected.qty),
      gstPct: selected.gstPct,
    });
    setSelectedSuppliersForItem([]); // Reset supplier selection for new item
  };

  // 5. Handle Multi-Select Suppliers (Right Side)
  const toggleSupplierForItem = (supplierId: number) => {
    setSelectedSuppliersForItem((prev) =>
      prev.includes(supplierId)
        ? prev.filter((id) => id !== supplierId)
        : [...prev, supplierId],
    );
  };

  // 6. Confirm Add Item (Push to Table)
  const handleConfirmAddItem = () => {
    if (!addRow.key) return toasterrormsg("Select an item first.");
    if (!selectedSuppliersForItem.length)
      return toasterrormsg(
        "Select at least one supplier from the right panel.",
      );
    if (Number(addRow.qty) <= 0)
      return toasterrormsg("Quantity must be greater than 0.");

    // Ek item ke liye jitne supplier select kiye hain, utni rows banengi table mein
    const newRow: RfqItem = {
      id: `${Date.now()}-${addRow.itemId}`,
      itemId: addRow.itemId,
      itemCode: addRow.itemCode,
      itemName: addRow.itemName,
      hsn: addRow.hsn,
      unit: addRow.unit,
      qty: Number(addRow.qty),
      gstPct: addRow.gstPct,
      suppliers: selectedSuppliersForItem.map((sid) => {
        const supplier = suppliers.find(
          (s) => Number(s.id || s.accountId) === sid,
        );
        return {
          supplierId: sid,
          supplierName: supplier?.accountName || supplier?.name || "Unknown",
        };
      }),
    };

    setItems((prev) => [...prev, newRow]);
    setIndentItems((prev) => prev.filter((r) => r.id !== addRow.key)); // Remove from dropdown

    // Reset
    setAddRow({
      key: null,
      itemId: null,
      itemCode: "",
      itemName: "",
      hsn: "",
      unit: "",
      qty: "",
      gstPct: 0,
    });
    setSelectedSuppliersForItem([]);
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const removed = prev.find((i) => i.id === id);
      if (removed) {
        // Wapas dropdown mein add karein agar uss item ka koi aur row nahi bacha
        const stillExists = prev.some(
          (i) => i.id !== id && i.itemId === removed.itemId,
        );
        if (!stillExists) {
          setIndentItems((prevIndent) => [
            ...prevIndent,
            {
              id: removed.id, // Note: using row id as indent item id might cause issues, ideally use itemId
              itemId: removed.itemId,
              itemCode: removed.itemCode,
              itemName: removed.itemName,
              hsn: removed.hsn,
              unit: removed.unit,
              qty: removed.qty,
              gstPct: removed.gstPct,
            },
          ]);
        }
      }
      return prev.filter((i) => i.id !== id);
    });
  };

  // 7. Final Submit
  const handleSubmit = async () => {
    if (!selectedIndent) return toasterrormsg("Please select an indent.");
    if (!items.length) return toasterrormsg("Please add at least one item.");

    setSubmitting(true);
    try {
      const fyId = localStorage.getItem("financialYearId");
      const companyId = localStorage.getItem("companyId") || "";

      const payload = {
        financialYearId: Number(fyId),
        indentId: selectedIndent.indentId || selectedIndent.id,
        rfqDate,
        createdBy: Number(companyId),
        createdType: "Super Admin",
        items: items.flatMap((i) =>
          i.suppliers.map((s) => ({
            itemId: i.itemId,
            supplierId: s.supplierId,
            qty: i.qty,
          })),
        ),
      };

      const res = await Post("rfq/create", payload, false); // API endpoint change karein
      if (res.data?.success) {
        toastsuccessmsg("RFQ created successfully!");
        navigate("/RFQ/request-for-quotation");
      } else {
        toasterrormsg(res.data?.message || "Failed to create RFQ.");
      }
    } catch (err: any) {
      toasterrormsg(err?.response?.data?.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredSuppliers = useMemo(() => {
    const q = supplierSearch.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter((s) => {
      const name = s.accountName ?? s.name ?? s.account_name ?? "";
      return name.toLowerCase().includes(q);
    });
  }, [suppliers, supplierSearch]);

  const roCls =
    "w-full rounded-lg border border-gray-300 bg-gray-50 px-2.5 py-[8px] text-xs text-gray-700 select-none dark:border-dark-500 dark:bg-dark-800 dark:text-dark-200";
  const iCls =
    "w-full rounded-lg border border-gray-300 bg-white px-2.5 py-[8px] text-right text-xs text-gray-800 focus:border-primary focus:ring-2 focus:ring-primary/40 focus:outline-none dark:border-dark-500 dark:bg-dark-700 dark:text-dark-50";

  return (
    <div className="dark:bg-dark-900 min-h-screen bg-gray-50 px-3 py-5 sm:px-4 lg:px-5">
      <div className="w-full max-w-none">
        {/* Header */}
        <div className="dark:border-dark-500 mb-5 flex flex-col gap-3 border-b border-gray-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="dark:text-dark-50 text-xl font-extrabold text-gray-800 sm:text-2xl">
            Create Request For Quotation
          </h1>
          <div className="flex gap-2">
            <Link to="/RFQ/request-for-quotation">
              <Button variant="outlined">
                <ChevronLeftIcon className="mr-1 size-4" /> Cancel
              </Button>
            </Link>
            <Button
              color="primary"
              disabled={submitting}
              onClick={handleSubmit}
            >
              {submitting ? "Saving..." : "Save RFQ"}
            </Button>
          </div>
        </div>

        {/* Main Card */}
        <section className="dark:border-dark-500 dark:bg-dark-700 rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-col lg:flex-row">
            {/* LEFT SIDE */}
            <div className="dark:divide-dark-500 flex-1 divide-y divide-dashed divide-gray-300">
              <SectionBlock title="RFQ Details">
                <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="sm:col-span-2">
                    <FieldLabel required>Select Indent</FieldLabel>
                    <Combobox
                      data={indentList}
                      displayField="indentNo"
                      value={selectedIndent}
                      onChange={handleIndentSelect}
                      placeholder="Search Indent..."
                      searchFields={["indentNo"]}
                    />
                  </div>
                  <Input
                    label="RFQ Number"
                    value={rfqNumber}
                    readOnly
                    placeholder="Generating..."
                  />
                  <div>
                    <FieldLabel required>RFQ Date</FieldLabel>
                    <DatePicker
                      value={rfqDate}
                      onChange={(d) =>
                        setRfqDate(d[0] ? d[0].toISOString().slice(0, 10) : "")
                      }
                      placeholder="Select Date"
                    />
                  </div>
                </div>
              </SectionBlock>
              {selectedIndent && (
                <SectionBlock title="Indent Details">
                  {/* Grid layout for labels and values */}
                  <div className="grid grid-cols-1 gap-x-6 gap-y-4 text-sm sm:grid-cols-2 md:grid-cols-4">
                    <div className="flex flex-col">
                      <span className="mb-1 text-xs font-semibold tracking-wider text-gray-400 uppercase">
                        Party Name
                      </span>
                      <span className="dark:text-dark-50 font-medium text-gray-800">
                        {indentPartyName || "N/A"}
                      </span>
                    </div>

                    <div className="flex flex-col">
                      <span className="mb-1 text-xs font-semibold tracking-wider text-gray-400 uppercase">
                        Indent Date
                      </span>
                      <span className="dark:text-dark-50 font-medium text-gray-800">
                        {selectedIndent.date
                          ? new Date(selectedIndent.date).toLocaleDateString(
                              "en-GB",
                            )
                          : "—"}
                      </span>
                    </div>

                    <div className="flex flex-col">
                      <span className="mb-1 text-xs font-semibold tracking-wider text-gray-400 uppercase">
                        Indent No.
                      </span>
                      <span className="dark:text-dark-50 font-medium text-gray-800">
                        {selectedIndent.indentNo || "—"}
                      </span>
                    </div>

                    <div className="flex flex-col">
                      <span className="mb-1 text-xs font-semibold tracking-wider text-gray-400 uppercase">
                        Created By
                      </span>
                      <span className="dark:text-dark-50 font-medium text-gray-800">
                        {selectedIndent.createdBy ||
                          selectedIndent.createdByName ||
                          "Super Admin"}
                      </span>
                    </div>

                    {/* Model Name (Agar zaroorat ho toh add kar sakte hain, abhi ke liye optional hai) */}
                    <div className="flex flex-col sm:col-span-2 md:col-span-4">
                      <span className="mb-1 text-xs font-semibold tracking-wider text-gray-400 uppercase">
                        Model Name
                      </span>
                      <span className="dark:text-dark-50 font-medium text-gray-800">
                        {selectedIndent.modelName || "—"}
                      </span>
                    </div>
                  </div>
                </SectionBlock>
              )}
              <SectionBlock title="Add Item">
                <div className="space-y-4">
                  <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-12">
                    <div className="md:col-span-6">
                      <Combobox
                        data={addCatalog}
                        displayField="itemName"
                        value={addComboValue}
                        onChange={handleItemSelect}
                        placeholder={
                          !selectedIndent
                            ? "Select an Indent first"
                            : "Select item"
                        }
                        searchFields={["itemCode", "itemName"]}
                      />
                    </div>
                    <div className="md:col-span-3">
                      <FieldLabel>Item Code</FieldLabel>
                      <div className={roCls}>{addRow.itemCode || "—"}</div>
                    </div>
                    <div className="md:col-span-3">
                      <FieldLabel>HSN Code</FieldLabel>
                      <div className={roCls}>{addRow.hsn || "—"}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 items-end gap-3 md:grid-cols-12">
                    <div className="col-span-3 md:col-span-5">
                      <FieldLabel>Item Name</FieldLabel>
                      <div className={roCls}>{addRow.itemName || "—"}</div>
                    </div>
                    <div className="md:col-span-2">
                      <FieldLabel>Unit</FieldLabel>
                      <div className={roCls + " text-center"}>
                        {addRow.unit || "—"}
                      </div>
                    </div>
                    <div className="md:col-span-2">
                      <FieldLabel>Tax %</FieldLabel>
                      <div className={roCls + " text-center"}>
                        {addRow.key ? `${addRow.gstPct}%` : "—"}
                      </div>
                    </div>
                    <div className="md:col-span-2">
                      <FieldLabel required>Qty</FieldLabel>
                      <input
                        type="number"
                        min={0}
                        value={addRow.qty}
                        disabled={!addRow.key}
                        onChange={(e) =>
                          setAddRow((r: any) => ({ ...r, qty: e.target.value }))
                        }
                        className={
                          iCls +
                          (!addRow.key ? " cursor-not-allowed bg-gray-50" : "")
                        }
                      />
                    </div>
                    <div className="flex justify-end md:col-span-1">
                      <button
                        type="button"
                        onClick={handleConfirmAddItem}
                        disabled={!addRow.key}
                        className={`flex h-9 w-9 items-center justify-center rounded-full transition-all ${
                          addRow.key
                            ? "bg-primary-600 hover:bg-primary/90 text-white shadow-md"
                            : "cursor-not-allowed bg-gray-100 text-gray-300"
                        }`}
                      >
                        <CheckIcon className="size-5" />
                      </button>
                    </div>
                  </div>

                  {addRow.key && (
                    <p className="text-primary text-xs font-medium">
                      {selectedSuppliersForItem.length > 0
                        ? `${selectedSuppliersForItem.length} supplier(s) selected. Click ✓ to add.`
                        : "Please select supplier(s) from the right panel."}
                    </p>
                  )}
                </div>
              </SectionBlock>

              <SectionBlock title="Item Details">
                <div className="table-wrapper dark:border-dark-500 max-h-96 overflow-auto rounded-lg border border-gray-200">
                  <Table hoverable className="w-full min-w-225 text-left">
                    <THead>
                      <Tr>
                        <Th className="sticky top-0 z-10 w-14 text-center">
                          SR No
                        </Th>
                        <Th className="sticky top-0 z-10">Item Code</Th>
                        <Th className="sticky top-0 z-10">Item Name</Th>
                        <Th className="sticky top-0 z-10">HSN</Th>
                        <Th className="sticky top-0 z-10">Unit</Th>
                        <Th className="sticky top-0 z-10 text-right">Qty</Th>
                        <Th className="sticky top-0 z-10 text-center">Tax %</Th>
                        <Th className="sticky top-0 z-10">Vendor (Supplier)</Th>
                        <Th className="sticky top-0 z-10 w-16 text-center">
                          Action
                        </Th>
                      </Tr>
                    </THead>
                    <TBody>
                      {items.length === 0 ? (
                        <Tr>
                          <Td
                            colSpan={9}
                            className="py-8 text-center text-sm text-gray-400"
                          >
                            Select an Indent, add items and select vendors to
                            see them here.
                          </Td>
                        </Tr>
                      ) : (
                        items.map((item, index) => (
                          <Tr key={item.id}>
                            <Td className="text-center text-gray-400">
                              {index + 1}
                            </Td>
                            <Td>{item.itemCode || "—"}</Td>
                            <Td>{item.itemName}</Td>
                            <Td>{item.hsn}</Td>
                            <Td>{item.unit}</Td>
                            <Td className="text-right">{item.qty}</Td>
                            <Td className="text-center">
                              <span className="bg-primary/10 text-primary rounded-full px-2 py-0.5 text-xs font-bold">
                                {item.gstPct}%
                              </span>
                            </Td>
                            <Td className="text-center">
                              <Button
                                variant="flat"
                                color="info"
                                className="h-8 gap-1.5 px-2"
                                onClick={() => {
                                  setVendorDrawerItem(item);
                                  setVendorDrawerOpen(true);
                                }}
                              >
                                <EyeIcon className="size-4.5" />
                                <span className="text-xs font-semibold">
                                  {item.suppliers.length}
                                </span>
                              </Button>
                            </Td>
                            <Td className="text-center">
                              <Button
                                variant="flat"
                                color="error"
                                className="size-8 p-0"
                                onClick={() => removeItem(item.id)}
                              >
                                <TrashIcon className="size-4.5" />
                              </Button>
                            </Td>
                          </Tr>
                        ))
                      )}
                    </TBody>
                  </Table>
                </div>
              </SectionBlock>
            </div>

            {/* RIGHT SIDE (Supplier Multi-Select Panel) */}
            <div className="dark:divide-dark-500 dark:lg:border-dark-500 shrink-0 divide-y divide-dashed divide-gray-300 lg:w-75 lg:border-l lg:border-gray-200">
              <SectionBlock title="Supplier Suggestions">
                <div className="mb-3">
                  <Input
                    value={supplierSearch}
                    onChange={(e) => setSupplierSearch(e.target.value)}
                    placeholder="Search supplier..."
                  />
                </div>

                <p className="mb-3 text-xs font-medium text-gray-400">
                  {addRow.key
                    ? "Select one or more vendors for this item"
                    : "Select an item first to choose vendors"}
                </p>

                {loadingSuppliers ? (
                  <div className="text-center text-sm text-gray-400">
                    Loading suppliers...
                  </div>
                ) : filteredSuppliers.length === 0 ? (
                  <div className="text-center text-sm text-gray-400">
                    No matching suppliers.
                  </div>
                ) : (
                  <div className="max-h-[calc(100vh-280px)] space-y-2 overflow-y-auto pr-1">
                    {filteredSuppliers.map((supplier) => {
                      const sid = Number(supplier.id || supplier.accountId);
                      const isSelected = selectedSuppliersForItem.includes(sid);
                      return (
                        <div
                          key={sid}
                          onClick={() =>
                            addRow.key && toggleSupplierForItem(sid)
                          }
                          className={`flex items-start gap-3 rounded-xl border p-3 transition ${
                            !addRow.key
                              ? "cursor-not-allowed border-gray-100 opacity-60"
                              : isSelected
                                ? "border-primary bg-primary/5 cursor-pointer"
                                : "hover:border-primary/50 dark:border-dark-500 dark:hover:bg-dark-600 cursor-pointer border-gray-200 hover:bg-gray-50"
                          }`}
                        >
                          <div className="mt-0.5">
                            <Checkbox
                              checked={isSelected}
                              disabled={!addRow.key}
                              onChange={() => {}}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="dark:text-dark-50 block truncate text-sm font-semibold text-gray-800">
                              {supplier.accountName ||
                                supplier.name ||
                                "Unnamed"}
                            </span>
                            <span className="mt-0.5 block text-xs text-gray-500">
                              Mobile: {supplier.mobileNo || "—"}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </SectionBlock>
            </div>
          </div>
        </section>
        <Transition appear show={vendorDrawerOpen} as={Fragment}>
          <Dialog
            as="div"
            className="relative z-100"
            onClose={() => setVendorDrawerOpen(false)}
          >
            {/* Backdrop */}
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

            {/* Drawer Panel */}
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
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold text-white">
                    Selected Vendors
                  </h3>
                  <p className="truncate text-xs text-white/80">
                    {vendorDrawerItem?.itemName} (
                    {vendorDrawerItem?.itemCode || "—"})
                  </p>
                </div>
                <Button
                  onClick={() => setVendorDrawerOpen(false)}
                  variant="flat"
                  isIcon
                  className="size-6 rounded-full text-white"
                >
                  <XMarkIcon className="size-4.5" />
                </Button>
              </div>

              {/* Vendor List */}
              <div className="hide-scrollbar grow space-y-2 overflow-y-auto px-4 py-4 sm:px-5">
                {vendorDrawerItem?.suppliers.map((s, idx) => {
                  const full = suppliers.find(
                    (x) => Number(x.id || x.accountId) === s.supplierId,
                  );
                  return (
                    <div
                      key={s.supplierId}
                      className="dark:border-dark-500 flex items-start gap-3 rounded-xl border border-gray-200 p-3"
                    >
                      <span className="bg-primary/10 text-primary flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="dark:text-dark-50 block truncate text-sm font-semibold text-gray-800">
                          {s.supplierName}
                        </span>
                        <span className="mt-0.5 block text-xs text-gray-500">
                          Mobile: {full?.mobileNo || "—"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Footer */}
              <div className="dark:border-dark-500 flex justify-end gap-3 border-t border-gray-200 px-4 py-4 sm:px-5">
                <Button
                  type="button"
                  onClick={() => setVendorDrawerOpen(false)}
                >
                  Close
                </Button>
              </div>
            </TransitionChild>
          </Dialog>
        </Transition>
      </div>
    </div>
  );
}
