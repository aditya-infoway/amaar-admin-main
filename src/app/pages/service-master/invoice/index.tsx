import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  RowSelectionState,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";

import { Page } from "@/components/shared/Page";
import { Input } from "@/components/ui";
import { Listbox } from "@/components/shared/form/StyledListbox";
import { Get, GetBlob, toasterrormsg } from "@/ApiHelper";
import { fuzzyFilter } from "@/utils/react-table/fuzzyFilter";
import { exportToExcel, exportToPdf } from "../shared/export";
import { MasterTable } from "../shared/MasterTable";
import { MasterToolbar } from "../shared/MasterToolbar";
import { columns, exportColumns } from "./columns";
import { Invoice, mapApiInvoice } from "./data";

const BASE_PATH = "/service-master/invoice";

export default function InvoicePage() {
  const navigate = useNavigate();
  const [data, setData] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [showFilters, setShowFilters] = useState(false);
  const [filterParty, setFilterParty] = useState("");
  const [filterTerms, setFilterTerms] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
const API_URL = import.meta.env.VITE_API_URL; // apna base URL
const TOKEN_KEY = "token";                    // apna token key (localStorage)


  const fetchAll = async () => {
    try {
      setLoading(true);
      const financialYearId = localStorage.getItem("financialYearId");
      const res = await Get("invoice/list", { financialYearId }, false);
      if (res.data?.success) {
        setData((res.data.data || []).map(mapApiInvoice));
      } else {
        toasterrormsg(res.data?.message || "Failed to load invoices.");
      }
    } catch (err: any) {
      toasterrormsg(err?.response?.data?.message || "Failed to load invoices.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const termsOptions = useMemo(
    () =>
      [...new Set(data.map((i) => i.terms))]
        .filter(Boolean)
        .map((n) => ({ id: n, label: n })),
    [data],
  );

  const statusOptions = useMemo(
    () =>
      [...new Set(data.map((i) => i.status))]
        .filter(Boolean)
        .map((n) => ({ id: n, label: n })),
    [data],
  );

  const filteredData = useMemo(
    () =>
      data.filter((i) => {
        if (
          filterParty &&
          !(i.partyName || "").toLowerCase().includes(filterParty.toLowerCase())
        )
          return false;
        if (filterTerms && i.terms !== filterTerms) return false;
        if (filterStatus && i.status !== filterStatus) return false;
        return true;
      }),
    [data, filterParty, filterTerms, filterStatus],
  );

const handlePrintRow = async (row: Invoice) => {
  try {
    const res = await GetBlob(`invoice/print/${row.id}`);
    const blob: Blob = res.data;

    // backend error JSON bheje to PDF ki jagah wahi message dikhao
    if (!blob.type.includes("application/pdf")) {
      const text = await blob.text();
      let msg = "Failed to generate invoice.";
      try {
        msg = JSON.parse(text).message || msg;
      } catch {}
      toasterrormsg(msg);
      return;
    }

    const blobUrl = window.URL.createObjectURL(blob);
    window.open(blobUrl, "_blank");
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60_000);
  } catch (err: any) {
    toasterrormsg(err?.message || "Failed to print invoice.");
  }
};
const handlePrintRow2 = async (row: Invoice) => {
  try {
    const res = await GetBlob(`invoice/print2/${row.id}`); // ✅ naya endpoint
    const blob: Blob = res.data;

    if (!blob.type.includes("application/pdf")) {
      const text = await blob.text();
      let msg = "Failed to generate invoice.";
      try {
        msg = JSON.parse(text).message || msg;
      } catch {}
      toasterrormsg(msg);
      return;
    }

    const blobUrl = window.URL.createObjectURL(blob);
    window.open(blobUrl, "_blank");
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60_000);
  } catch (err: any) {
    toasterrormsg(err?.message || "Failed to print invoice.");
  }
};

 const table = useReactTable({
  data: filteredData,
  columns,
  state: { globalFilter, sorting, rowSelection },
  enableRowSelection: true,
  getRowId: (row) => row.id,
 meta: {
  viewRow: (row: Invoice) => navigate(`${BASE_PATH}/view/${row.id}`),
  printRow: handlePrintRow,
    printRow2: handlePrintRow2,
},
  filterFns: { fuzzy: fuzzyFilter },
  globalFilterFn: fuzzyFilter,
  onGlobalFilterChange: setGlobalFilter,
  onSortingChange: setSorting,
  onRowSelectionChange: setRowSelection,
  getCoreRowModel: getCoreRowModel(),
  getFilteredRowModel: getFilteredRowModel(),
  getSortedRowModel: getSortedRowModel(),
  getPaginationRowModel: getPaginationRowModel(),
});

  const allOpt = { id: "", label: "All" };

  return (
    <Page title="Invoice">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Invoice"
          createLabel="Create Invoice"
          searchPlaceholder="Search invoices..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          onCreate={() => navigate(`${BASE_PATH}/create`)}
          onExportExcel={() => exportToExcel(filteredData, exportColumns, "invoices")}
          onExportPdf={() =>
            exportToPdf(filteredData, exportColumns, "Invoice List", "invoices")
          }
          filterPanel={
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Party Name"
                value={filterParty}
                onChange={(e) => setFilterParty(e.target.value)}
                placeholder="Filter by party name"
              />
              <Listbox
                data={[allOpt, ...termsOptions]}
                value={[allOpt, ...termsOptions].find((o) => o.id === filterTerms) || allOpt}
                onChange={(item) => setFilterTerms(item.id)}
                label="Terms"
                placeholder="All terms"
                displayField="label"
              />
              <Listbox
                data={[allOpt, ...statusOptions]}
                value={[allOpt, ...statusOptions].find((o) => o.id === filterStatus) || allOpt}
                onChange={(item) => setFilterStatus(item.id)}
                label="Status"
                placeholder="All statuses"
                displayField="label"
              />
            </div>
          }
        />

        <MasterTable
          table={table}
          columnCount={columns.length}
          emptyMessage={
            loading
              ? "Loading invoices..."
              : "No invoices found. Click Create Invoice to add one."
          }
        />
      </div>
    </Page>
  );
}