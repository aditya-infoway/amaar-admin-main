// src/pages/job-application/JobApplicationPage.tsx
import { useEffect, useState } from "react";
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { Page } from "@/components/shared/Page";
import { MasterTable } from "../shared/MasterTable";
import { MasterToolbar } from "../shared/MasterToolbar";
import { Get, toasterrormsg } from "@/ApiHelper";

// 1. Import the export functions
import { exportToExcel, exportToPdf } from "../shared/export";

// 2. Import exportColumns
import { columns, JobApplicationRow, exportColumns } from "./columns";

export default function JobApplicationPage() {
  const [data, setData] = useState<JobApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const response = await Get("master/job-application/list", {}, false);
        if (response?.data?.success) {
          setData(response.data.data);
        }
      } catch (error) {
        toasterrormsg("Failed to load job applications");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const table = useReactTable({
    data,
    columns,
    state: { globalFilter, sorting },
    getRowId: (row) => String(row.applicationId),
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  // 3. Create the export rows based on the current table view (filtered/sorted)
  const exportRows = table
    .getFilteredRowModel()
    .rows.map((row) => row.original);

  return (
    <Page title="Job Applications">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Job Applications"
          searchPlaceholder="Search by name, position, email..."
          table={table}
          showFilters={false}
          // 4. Wire up the export functions
          onExportExcel={() =>
            exportToExcel(exportRows, exportColumns, "job-applications")
          }
          onExportPdf={() =>
            exportToPdf(
              exportRows,
              exportColumns,
              "Job Application List",
              "job-applications",
            )
          }
          onToggleFilters={() => {}}
        />
        <MasterTable
          table={table}
          columnCount={columns.length}
          emptyMessage={
            loading ? "Loading applications..." : "No job applications found."
          }
        />
      </div>
    </Page>
  );
}
