import {
  getCoreRowModel, getFilteredRowModel, getPaginationRowModel, getSortedRowModel,
  RowSelectionState, SortingState, useReactTable,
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
import { JobCardClose, mapApiJobCardClose } from "./data";

const BASE_PATH = "/service-master/jobcard-close";

export default function JobCardClosePage() {
  const navigate = useNavigate();
  const [data, setData] = useState<JobCardClose[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [showFilters, setShowFilters] = useState(false);
  const [filterJobCardNo, setFilterJobCardNo] = useState("");

  const fetchAll = async () => {
    setLoading(true);
    try {
      const res = await Get("jobcard-close/list", {}, false);
      if (res.data?.success) {
        setData((res.data.data || []).map(mapApiJobCardClose));
      } else {
        toasterrormsg(res.data?.message || "Failed to fetch job card close.");
      }
    } catch {
      toasterrormsg("Something went wrong while fetching job card close.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const filteredData = useMemo(() => {
    const q = filterJobCardNo.toLowerCase();
    return data.filter((i) => !q || (i.jobCardNo || "").toLowerCase().includes(q));
  }, [data, filterJobCardNo]);

  const deleteIds = async (ids: string[]) => {
    await Promise.all(
      ids.map((id) => Delete("jobcard-close/delete", { jobCardCloseId: Number(id) }, false)),
    );
  };

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting, rowSelection },
    enableRowSelection: true,
    getRowId: (row) => row.id,
    meta: {
      openEditDrawer: (row: JobCardClose) => navigate(`${BASE_PATH}/view/${row.id}`),
      deleteRow: async (row: any) => {
        try {
          await deleteIds([row.original.id]);
          toastsuccessmsg("Job card close deleted successfully.");
          fetchAll();
        } catch {
          toasterrormsg("Something went wrong while deleting.");
        }
      },
      deleteRows: async (rows: any[]) => {
        try {
          await deleteIds(rows.map((r) => r.original.id));
          setRowSelection({});
          toastsuccessmsg("Selected records deleted successfully.");
          fetchAll();
        } catch {
          toasterrormsg("Something went wrong while deleting.");
        }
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
    <Page title="Jobcard Close">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Jobcard Close"
          createLabel="Create Jobcard Close"
          searchPlaceholder="Search job card close..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          onCreate={() => navigate(`${BASE_PATH}/create`)}
          onExportExcel={() => exportToExcel(filteredData, exportColumns, "jobcard-close")}
          onExportPdf={() =>
            exportToPdf(filteredData, exportColumns, "Jobcard Close List", "jobcard-close")
          }
          filterPanel={
            <div className="grid gap-4 sm:grid-cols-3">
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
              ? "Loading job card close..."
              : "No records found. Click Create Jobcard Close to add one."
          }
        />
      </div>
    </Page>
  );
}