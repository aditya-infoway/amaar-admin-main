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
import { fuzzyFilter } from "@/utils/react-table/fuzzyFilter";
import { Get, Delete, toastsuccessmsg, toasterrormsg } from "@/ApiHelper";
import { exportToExcel, exportToPdf } from "../shared/export";
import { MasterTable } from "../shared/MasterTable";
import { MasterToolbar } from "../shared/MasterToolbar";
import { columns, exportColumns } from "./columns";
import { PartsIssue, mapApiPartsIssueToPartsIssue } from "./data";
import { PartsIssueDrawer } from "./PartsIssueDrawer";
export default function PartsIssuePage() {
  const navigate = useNavigate();
  const [data, setData] = useState<PartsIssue[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [showFilters, setShowFilters] = useState(false);
  const [filterIssueNo, setFilterIssueNo] = useState("");
  const [filterJobCardNo, setFilterJobCardNo] = useState("");
const [drawerOpen, setDrawerOpen] = useState(false);
const [viewingId, setViewingId] = useState<string | null>(null);
  const fetchAll = async () => {
    setLoading(true);
    try {
      const response = await Get("partsissue/list", {}, false);
      if (response.data?.success) {
        setData((response.data.data || []).map(mapApiPartsIssueToPartsIssue));
      } else {
        toasterrormsg(response.data?.message || "Failed to fetch parts issues.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while fetching parts issues.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const filteredData = useMemo(() => {
    const has = (v: string, q: string) =>
      (v || "").toLowerCase().includes(q.toLowerCase());
    return data.filter(
      (item) =>
        (!filterIssueNo || has(item.issueNo, filterIssueNo)) &&
        (!filterJobCardNo || has(item.jobCardNo, filterJobCardNo)),
    );
  }, [data, filterIssueNo, filterJobCardNo]);

  const handleDeleteOne = async (row: PartsIssue) => {
    try {
      const response = await Delete(
        "partsissue/delete",
        { partsIssueId: Number(row.id) },
        false,
      );
      if (response.data?.success) {
        toastsuccessmsg(response.data?.message || "Parts issue deleted successfully.");
        setData((prev) => prev.filter((item) => item.id !== row.id));
      } else {
        toasterrormsg(response.data?.message || "Failed to delete parts issue.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while deleting the parts issue.");
    }
  };

  const handleDeleteMany = async (rows: { original: PartsIssue }[]) => {
    try {
      await Promise.all(
        rows.map((r) =>
          Delete("partsissue/delete", { partsIssueId: Number(r.original.id) }, false),
        ),
      );
      const ids = new Set(rows.map((r) => r.original.id));
      setData((prev) => prev.filter((item) => !ids.has(item.id)));
      setRowSelection({});
      toastsuccessmsg("Selected parts issues deleted successfully.");
    } catch (error) {
      toasterrormsg("Something went wrong while deleting parts issues.");
    }
  };

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting, rowSelection },
    enableRowSelection: true,
    getRowId: (row) => row.id,
meta: {
  openEditDrawer: (row: PartsIssue) => {
    setViewingId(row.id);
    setDrawerOpen(true);
  },
  deleteRow: (row) => handleDeleteOne(row.original),
  deleteRows: (rows) => handleDeleteMany(rows),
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
    <Page title="Parts Issue">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Parts Issue"
          createLabel="Create Parts Issue"
          searchPlaceholder="Search parts issues..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          onCreate={() => navigate("/service-master/parts-issue/create")}
          onExportExcel={() => exportToExcel(filteredData, exportColumns, "parts-issues")}
          onExportPdf={() =>
            exportToPdf(filteredData, exportColumns, "Parts Issue List", "parts-issues")
          }
          filterPanel={
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Issue No."
                value={filterIssueNo}
                onChange={(e) => setFilterIssueNo(e.target.value)}
                placeholder="Filter by issue no."
              />
              <Input
                label="Job Card No."
                value={filterJobCardNo}
                onChange={(e) => setFilterJobCardNo(e.target.value)}
                placeholder="Filter by job card no."
              />
            </div>
          }
        />

        <MasterTable
          table={table}
          columnCount={columns.length}
          emptyMessage={
            loading
              ? "Loading parts issues..."
              : "No parts issues found. Click Create Parts Issue to add one."
          }
        />
        <PartsIssueDrawer
  isOpen={drawerOpen}
  close={() => setDrawerOpen(false)}
  partsIssueId={viewingId}
/>
      </div>
    </Page>
  );
}