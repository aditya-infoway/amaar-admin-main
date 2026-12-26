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

import { Page } from "@/components/shared/Page";
import { Input } from "@/components/ui";
import { Listbox } from "@/components/shared/form/StyledListbox";
import { fuzzyFilter } from "@/utils/react-table/fuzzyFilter";
import {
  Get,
  Post,
  Put,
  Delete,
  toastsuccessmsg,
  toasterrormsg,
} from "@/ApiHelper";
import { exportToExcel, exportToPdf } from "../shared/export";
import { MasterTable } from "../shared/MasterTable";
import { MasterToolbar } from "../shared/MasterToolbar";
import { statusOptions } from "../shared/constants";
import { JobTypeDrawer } from "./JobTypeDrawer";
import { columns, exportColumns } from "./columns";
import { emptyJobType, mapApiJobTypeToJobType, JobType } from "./data";

export default function JobTypePage() {
  const [data, setData] = useState<JobType[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<JobType | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filterName, setFilterName] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // ---- Fetch job types ----
  const fetchAll = async () => {
    setLoading(true);
    try {
      const response = await Get("master/jobtype/list", {}, false);
      if (response.data?.success) {
        setData((response.data.data || []).map(mapApiJobTypeToJobType));
      } else {
        toasterrormsg(response.data?.message || "Failed to fetch job types.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while fetching job type data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      if (
        filterName &&
        !item.jobTypeName.toLowerCase().includes(filterName.toLowerCase())
      )
        return false;
      if (filterStatus && item.status !== filterStatus) return false;
      return true;
    });
  }, [data, filterName, filterStatus]);

  // ---- Save (create or update) via API ----
  const handleSave = async (item: JobType) => {
    const payload: any = {
      jobTypeName: item.jobTypeName,
      status: item.status,
    };

    try {
      if (item.id) {
        const response = await Put(
          "master/jobtype/update",
          { jobTypeId: Number(item.id), ...payload },
          false,
        );
        if (response.data?.success) {
          toastsuccessmsg(
            response.data?.message || "Job type updated successfully.",
          );
          fetchAll();
        } else {
          toasterrormsg(response.data?.message || "Failed to update job type.");
        }
      } else {
        // ===== companyId localStorage se, createdType default "Super Admin" =====
        const companyId = localStorage.getItem("companyId") || "";
        payload.createdBy = Number(companyId);
        payload.createdType = "Super Admin";

        const response = await Post("master/jobtype/create", payload, false);
        if (response.data?.success) {
          toastsuccessmsg(
            response.data?.message || "Job type created successfully.",
          );
          fetchAll();
        } else {
          toasterrormsg(response.data?.message || "Failed to create job type.");
        }
      }
    } catch (error) {
      toasterrormsg("Something went wrong while saving the job type.");
    }
  };

  const handleDeleteOne = async (row: JobType) => {
    try {
      const response = await Delete(
        "master/jobtype/delete",
        { jobTypeId: Number(row.id) },
        false,
      );
      if (response.data?.success) {
        toastsuccessmsg(
          response.data?.message || "Job type deleted successfully.",
        );
        setData((prev) => prev.filter((item) => item.id !== row.id));
      } else {
        toasterrormsg(response.data?.message || "Failed to delete job type.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while deleting the job type.");
    }
  };

  const handleDeleteMany = async (rows: { original: JobType }[]) => {
    try {
      await Promise.all(
        rows.map((r) =>
          Delete(
            "master/jobtype/delete",
            { jobTypeId: Number(r.original.id) },
            false,
          ),
        ),
      );
      const ids = new Set(rows.map((r) => r.original.id));
      setData((prev) => prev.filter((item) => !ids.has(item.id)));
      setRowSelection({});
      toastsuccessmsg("Selected job types deleted successfully.");
    } catch (error) {
      toasterrormsg("Something went wrong while deleting job types.");
    }
  };

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting, rowSelection },
    enableRowSelection: true,
    getRowId: (row) => row.id,
    meta: {
      openEditDrawer: (row: JobType) => {
        setEditing(row);
        setDrawerOpen(true);
      },
      deleteRow: (row) => handleDeleteOne(row.original),
      deleteRows: (rows) => handleDeleteMany(rows),
       ...({ refreshData: () => fetchAll() } as any),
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
    <Page title="Job Type">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Job Type"
          createLabel="Create Job Type"
          searchPlaceholder="Search job types..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          onCreate={() => {
            setEditing(emptyJobType());
            setDrawerOpen(true);
          }}
          onExportExcel={() =>
            exportToExcel(filteredData, exportColumns, "job-types")
          }
          onExportPdf={() =>
            exportToPdf(filteredData, exportColumns, "Job Type List", "job-types")
          }
          filterPanel={
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Job Type Name"
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
                placeholder="Filter by name"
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
              ? "Loading job types..."
              : "No job types found. Click Create Job Type to add one."
          }
        />
      </div>

      <JobTypeDrawer
        isOpen={drawerOpen}
        close={() => setDrawerOpen(false)}
        jobType={editing}
        onSave={handleSave}
      />
    </Page>
  );
}