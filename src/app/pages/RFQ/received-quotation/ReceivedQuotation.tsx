import { Fragment, useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogPanel,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import {
  CheckCircleIcon,
  EyeIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { CheckCircleIcon as CheckCircleSolidIcon } from "@heroicons/react/24/solid";
import {
  Button,
  Input,
  Table,
  TBody,
  Td,
  Th,
  THead,
  Tr,
} from "@/components/ui";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import { Get, toasterrormsg } from "@/ApiHelper";

const money = (n: number | null | undefined) =>
  n === null || n === undefined
    ? "—"
    : Number(n).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

const PAGE_SIZES = [10, 25, 50];

export default function ReceivedQuotationPage() {
  const [indents, setIndents] = useState<any[]>([]);
  const [selectedIndent, setSelectedIndent] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [summary, setSummary] = useState({ suppliers: 0, received: 0 });
  const [loadingIndents, setLoadingIndents] = useState(true);
  const [loadingQuotes, setLoadingQuotes] = useState(false);

  // search + pagination
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  // vendor drawer
  const [drawerItem, setDrawerItem] = useState<any>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // 1. Dropdown: sirf wahi indents jinke liye RFQ bana hai
  useEffect(() => {
    (async () => {
      try {
        const fyId = localStorage.getItem("financialYearId");
        const res = await Get(
          "rfq/quotation/indents",
          { financialYearId: fyId },
          false,
        );
        if (res.data?.success) setIndents(res.data.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingIndents(false);
      }
    })();
  }, []);

  // 2. Indent select -> item-wise list (vendors har item ke andar)
  const handleIndentSelect = async (val: any) => {
    setSelectedIndent(val);
    setItems([]);
    setSummary({ suppliers: 0, received: 0 });
    setSearch("");
    setPage(1);
    if (!val) return;

    setLoadingQuotes(true);
    try {
      const res = await Get(
        `rfq/quotation/by-indent/${val.indentId || val.id}`,
        {},
        false,
      );
      if (res.data?.success) {
        setItems(res.data.data?.items || []);
        setSummary(res.data.data?.summary || { suppliers: 0, received: 0 });
      } else {
        toasterrormsg(res.data?.message || "Failed to load quotations.");
      }
    } catch (err: any) {
      toasterrormsg(
        err?.response?.data?.message || "Failed to load quotations.",
      );
    } finally {
      setLoadingQuotes(false);
    }
  };

  // search
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((it) =>
      [it.itemCode, it.itemName, it.hsnCode, it.unit].some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(q),
      ),
    );
  }, [items, search]);

  // pagination
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * pageSize;
  const pageRows = filtered.slice(startIdx, startIdx + pageSize);

  const pageNumbers = useMemo(() => {
    const start = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
    const end = Math.min(totalPages, start + 4);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  }, [currentPage, totalPages]);

  const openDrawer = (item: any) => {
    setDrawerItem(item);
    setDrawerOpen(true);
  };

  const pagerBtn =
    "flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="dark:bg-dark-900 min-h-screen bg-gray-50 px-3 py-5 sm:px-4 lg:px-5">
      <div className="w-full max-w-none">
        {/* Header */}
        <div className="dark:border-dark-500 mb-5 border-b border-gray-200 pb-4">
          <h1 className="dark:text-dark-50 text-xl font-extrabold text-gray-800 sm:text-2xl">
            Received Quotation
          </h1>
        </div>

        {/* Indent select */}
        <section className="dark:border-dark-500 dark:bg-dark-700 mb-5 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="input-label mb-1.5 block">
                <span className="input-label dark:text-dark-100 font-semibold text-gray-700">
                  Select Indent<span className="text-error ml-0.5">*</span>
                </span>
              </label>
              <Combobox
                data={indents}
                displayField="indentNo"
                value={selectedIndent}
                onChange={handleIndentSelect}
                placeholder={
                  loadingIndents ? "Loading indents..." : "Search Indent..."
                }
                searchFields={["indentNo"]}
              />
            </div>

            {selectedIndent && (
              <>
                <div className="flex flex-col">
                  <span className="mb-1 text-xs font-semibold tracking-wider text-gray-400 uppercase">
                    Model Name
                  </span>
                  <span className="dark:text-dark-50 text-sm font-medium text-gray-800">
                    {selectedIndent.modelName || "—"}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="mb-1 text-xs font-semibold tracking-wider text-gray-400 uppercase">
                    Quotations Received
                  </span>
                  <span className="dark:text-dark-50 text-sm font-medium text-gray-800">
                    {summary.received} of {summary.suppliers} suppliers
                  </span>
                </div>
              </>
            )}
          </div>
        </section>

        {/* States */}
        {!selectedIndent && (
          <div className="dark:border-dark-500 dark:bg-dark-700 rounded-xl border border-dashed border-gray-300 bg-white py-12 text-center text-sm text-gray-400">
            Select an indent to view its items and the quotations received.
          </div>
        )}

        {selectedIndent && loadingQuotes && (
          <div className="py-12 text-center text-sm text-gray-400">
            Loading items...
          </div>
        )}

        {/* Item table */}
        {selectedIndent && !loadingQuotes && (
          <section className="dark:border-dark-500 dark:bg-dark-700 rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
              <h2 className="dark:text-dark-50 text-sm font-bold text-gray-800">
                Item Details
              </h2>
              <div className="w-full sm:w-72">
                <Input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search item..."
                />
              </div>
            </div>

            <div className="dark:border-dark-500 overflow-x-auto border-y border-gray-200">
              <Table hoverable className="w-full min-w-225 text-left">
                <THead>
                  <Tr>
                    <Th className="w-14 text-center">SR No</Th>
                    <Th>Item Code</Th>
                    <Th>Item Name</Th>
                    <Th>HSN</Th>
                    <Th>Unit</Th>
                    <Th className="text-right">Qty</Th>
                    <Th className="text-center">Tax %</Th>
                    <Th className="w-20 text-center">Action</Th>
                  </Tr>
                </THead>
                <TBody>
                  {pageRows.length === 0 ? (
                    <Tr>
                      <Td
                        colSpan={8}
                        className="py-8 text-center text-sm text-gray-400"
                      >
                        {items.length === 0
                          ? "No RFQ has been sent for this indent yet."
                          : "No matching items."}
                      </Td>
                    </Tr>
                  ) : (
                    pageRows.map((it, idx) => (
                      <Tr key={it.itemId}>
                        <Td className="text-center text-gray-400">
                          {startIdx + idx + 1}
                        </Td>
                        <Td>{it.itemCode || "—"}</Td>
                        <Td>{it.itemName}</Td>
                        <Td>{it.hsnCode || "—"}</Td>
                        <Td>{it.unit}</Td>
                        <Td className="text-right">{it.qty}</Td>
                        <Td className="text-center">
                          <span className="bg-primary/10 text-primary rounded-full px-2 py-0.5 text-xs font-bold">
                            {it.gstPct}%
                          </span>
                        </Td>
                        <Td className="text-center">
                          <Button
                            variant="flat"
                            color="info"
                            className="size-8 p-0"
                            title="View vendors"
                            onClick={() => openDrawer(it)}
                          >
                            <EyeIcon className="size-4.5" />
                          </Button>
                        </Td>
                      </Tr>
                    ))
                  )}
                </TBody>
              </Table>
            </div>

            {/* Pagination */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm text-gray-500 sm:px-5">
              <div className="flex items-center gap-2">
                <span>Show</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="dark:border-dark-500 dark:bg-dark-700 dark:text-dark-50 rounded-lg border border-gray-300 bg-white px-2 py-1 text-sm text-gray-800 focus:outline-none"
                >
                  {PAGE_SIZES.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <span>entries</span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className={`${pagerBtn} dark:hover:bg-dark-600 hover:bg-gray-100`}
                  disabled={currentPage === 1}
                  onClick={() => setPage(currentPage - 1)}
                >
                  ‹
                </button>
                {pageNumbers.map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`${pagerBtn} ${
                      n === currentPage
                        ? "bg-primary-600 font-semibold text-white"
                        : "dark:hover:bg-dark-600 hover:bg-gray-100"
                    }`}
                    onClick={() => setPage(n)}
                  >
                    {n}
                  </button>
                ))}
                <button
                  type="button"
                  className={`${pagerBtn} dark:hover:bg-dark-600 hover:bg-gray-100`}
                  disabled={currentPage === totalPages}
                  onClick={() => setPage(currentPage + 1)}
                >
                  ›
                </button>
              </div>

              <div>
                {filtered.length === 0
                  ? "0 entries"
                  : `${startIdx + 1} - ${Math.min(
                      startIdx + pageSize,
                      filtered.length,
                    )} of ${filtered.length} entries`}
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Vendor drawer */}
      <Transition appear show={drawerOpen} as={Fragment}>
        <Dialog
          as="div"
          className="relative z-100"
          onClose={() => setDrawerOpen(false)}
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
                  Vendor Quotations
                </h3>
                <p className="truncate text-xs text-white/80">
                  {drawerItem?.itemName} ({drawerItem?.itemCode || "—"})
                </p>
              </div>
              <Button
                onClick={() => setDrawerOpen(false)}
                variant="flat"
                isIcon
                className="size-6 rounded-full text-white"
              >
                <XMarkIcon className="size-4.5" />
              </Button>
            </div>

            {/* Vendor list */}
            <div className="hide-scrollbar grow space-y-3 overflow-y-auto px-4 py-4 sm:px-5">
              {drawerItem?.vendors?.map((v: any) => {
                const quoted = v.rate !== null && v.rate !== undefined;
                return (
                  <div
                    key={v.rfqItemId}
                    className="dark:border-dark-500 rounded-xl border border-gray-200 p-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <span className="dark:text-dark-50 block truncate text-sm font-semibold text-gray-800">
                          {v.supplierName || "Unnamed Supplier"}
                        </span>
                        <span className="mt-0.5 block text-xs text-gray-500">
                          Mobile: {v.mobileNo || "—"}
                        </span>
                        <span className="block truncate text-xs text-gray-500">
                          Email: {v.email || "—"}
                        </span>
                        <span className="mt-1 block text-xs text-gray-400">
                          {v.rfqNo}
                        </span>
                      </div>

                      {/* Rate + PO check */}
                      <div className="flex shrink-0 items-center gap-2">
                        <div className="text-right">
                          <span className="block text-[11px] text-gray-400 uppercase">
                            Rate
                          </span>
                          {quoted ? (
                            <span className="dark:text-dark-50 text-sm font-bold text-gray-800">
                              {money(v.rate)}
                            </span>
                          ) : (
                            <span className="text-xs font-medium text-amber-600">
                              Pending
                            </span>
                          )}
                        </div>

                        {v.poCreated ? (
                          <span
                            title={`PO created: ${v.poNumber}`}
                            aria-label={`PO created: ${v.poNumber}`}
                          >
                            <CheckCircleSolidIcon className="text-success size-7" />
                          </span>
                        ) : (
                          <span
                            title="PO not created yet"
                            aria-label="PO not created yet"
                          >
                            <CheckCircleIcon className="dark:text-dark-500 size-7 text-gray-300" />
                          </span>
                        )}
                      </div>
                    </div>

                    {v.poCreated && (
                      <p className="text-success mt-2 text-xs font-medium">
                        PO: {v.poNumber}
                        {v.poStatus ? ` (${v.poStatus})` : ""}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="dark:border-dark-500 flex justify-end gap-3 border-t border-gray-200 px-4 py-4 sm:px-5">
              <Button type="button" onClick={() => setDrawerOpen(false)}>
                Close
              </Button>
            </div>
          </TransitionChild>
        </Dialog>
      </Transition>
    </div>
  );
}