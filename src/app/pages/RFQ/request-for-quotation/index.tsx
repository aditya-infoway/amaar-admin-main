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
import { Get, toasterrormsg } from "@/ApiHelper";
import { fuzzyFilter } from "@/utils/react-table/fuzzyFilter";
import { exportToExcel, exportToPdf } from "../shared/export";
import { MasterTable } from "../shared/MasterTable";
import { MasterToolbar } from "../shared/MasterToolbar";
import { columns, exportColumns } from "./columns";
import { RfqListRow } from "./data";

export default function RfqListPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<RfqListRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const financialYearId = localStorage.getItem("financialYearId");
        // API endpoint change karein
        const res = await Get("rfq/list", { financialYearId }, false);
        if (res.data?.success) setData(res.data.data || []);
        else toasterrormsg(res.data?.message || "Failed to load RFQ list.");
      } catch (err: any) {
        toasterrormsg(
          err?.response?.data?.message || "Failed to load RFQ list.",
        );
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const removeLocally = (ids: Set<string>) =>
    setData((prev) => prev.filter((item) => !ids.has(item.id)));

  const table = useReactTable({
    data,
    columns,
    state: { globalFilter, sorting, rowSelection },
    enableRowSelection: true,
    getRowId: (row) => row.id,
    meta: {
      openEditDrawer: (row: RfqListRow) =>
        navigate(`/RFQ/request-for-quotation/edit/${row.id}`),
      viewRow: (row: RfqListRow) =>
        navigate(`/purchase-master/rfq/view/${row.id}`), // Details drawer ya page
      deleteRow: (row) => removeLocally(new Set([row.original.id])),
      deleteRows: (rows) => {
        removeLocally(new Set(rows.map((r) => r.original.id)));
        setRowSelection({});
      },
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

  return (
    <Page title="Request For Quotation">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Request For Quotation"
          createLabel="Create RFQ"
          searchPlaceholder="Search RFQ..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          onCreate={() => navigate("/RFQ/request-for-quotation/create")}
          onExportExcel={() => exportToExcel(data, exportColumns, "rfq-list")}
          onExportPdf={() =>
            exportToPdf(data, exportColumns, "RFQ List", "rfq-list")
          }
          filterPanel={
            <div>{/* Filters agar chahiye toh yahan add karein */}</div>
          }
        />
        <MasterTable
          table={table}
          columnCount={columns.length}
          emptyMessage={
            loading
              ? "Loading RFQs..."
              : "No RFQs found. Click Create RFQ to add one."
          }
        />
      </div>
    </Page>
  );
}
