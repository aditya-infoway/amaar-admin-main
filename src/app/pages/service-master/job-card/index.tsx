// JobCardPage.tsx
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
import { fuzzyFilter } from "@/utils/react-table/fuzzyFilter";
import { Get, Delete, toastsuccessmsg, toasterrormsg } from "@/ApiHelper";
import { exportToExcel, exportToPdf } from "./../shared/export";
import { MasterTable } from "./../shared/MasterTable";
import { MasterToolbar } from "./../shared/MasterToolbar";
import { statusOptions } from "./../shared/constants";
import { createColumns, exportColumns } from "./columns";
import { JobCard, mapApiJobCardToJobCard } from "./../shared/types";

export default function JobCardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<JobCard[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [showFilters, setShowFilters] = useState(false);

  // Filters
  const [filterJobCardNo, setFilterJobCardNo] = useState("");
  const [filterCustomerName, setFilterCustomerName] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const fetchAll = async () => {
    setLoading(true);
    try {
      // Replace with your actual API endpoint
      const response = await Get("job-card/list", {}, false);
      if (response.data?.success) {
        const mapped: JobCard[] = (response.data.data || []).map(
          mapApiJobCardToJobCard,
        );
        setData(mapped);
      } else {
        toasterrormsg(response.data?.message || "Failed to fetch job cards.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while fetching job cards.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const columns = useMemo(() => createColumns(), []);

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      if (
        filterJobCardNo &&
        !item.jobCardNo?.toLowerCase().includes(filterJobCardNo.toLowerCase())
      )
        return false;
      if (
        filterCustomerName &&
        !item.customerName
          ?.toLowerCase()
          .includes(filterCustomerName.toLowerCase())
      )
        return false;
      if (filterStatus && item.status !== filterStatus) return false;
      return true;
    });
  }, [data, filterJobCardNo, filterCustomerName, filterStatus]);

  const handleDeleteOne = async (row: JobCard) => {
    try {
      const response = await Delete(
        "job-card/delete",
        { id: Number(row.id) },
        false,
      );
      if (response.data?.success) {
        toastsuccessmsg(
          response.data?.message || "Job Card deleted successfully.",
        );
        setData((prev) => prev.filter((item) => item.id !== row.id));
      } else {
        toasterrormsg(response.data?.message || "Failed to delete job card.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while deleting the job card.");
    }
  };

  const handleDeleteMany = async (rows: { original: JobCard }[]) => {
    try {
      await Promise.all(
        rows.map((r) =>
          Delete("job-card/delete", { id: Number(r.original.id) }, false),
        ),
      );
      const ids = new Set(rows.map((r) => r.original.id));
      setData((prev) => prev.filter((item) => !ids.has(item.id)));
      setRowSelection({});
      toastsuccessmsg("Selected job cards deleted successfully.");
    } catch (error) {
      toasterrormsg("Something went wrong while deleting job cards.");
    }
  };

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting, rowSelection },
    getRowId: (row) => row.id,
    meta: {
      openEditDrawer: (row: JobCard) => {
        navigate(`/service-master/job-card/edit/${row.id}`);
      },
      viewRow: (row: JobCard) =>
    navigate(`/service-master/job-card/view/${row.id}`),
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
    <Page title="Job Cards">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Job Cards"
          createLabel="Create Job Card"
          searchPlaceholder="Search job cards..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          onCreate={() => navigate("/service-master/job-card/create")}
          onExportExcel={() =>
            exportToExcel(filteredData, exportColumns, "job-cards")
          }
          onExportPdf={() =>
            exportToPdf(
              filteredData,
              exportColumns,
              "Job Card List",
              "job-cards",
            )
          }
          filterPanel={
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Job Card No."
                value={filterJobCardNo}
                onChange={(e) => setFilterJobCardNo(e.target.value)}
                placeholder="Filter by job card no."
              />
              <Input
                label="Customer Name"
                value={filterCustomerName}
                onChange={(e) => setFilterCustomerName(e.target.value)}
                placeholder="Filter by customer name"
              />
              <Listbox
                data={[{ id: "", label: "All" }, ...statusOptions]}
                value={
                  [{ id: "", label: "All" }, ...statusOptions].find(
                    (item) => item.id === filterStatus,
                  ) || { id: "", label: "All" }
                }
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
              ? "Loading job cards..."
              : "No job cards found. Click Create Job Card to add one."
          }
        />
      </div>
    </Page>
  );
}
