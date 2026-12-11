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
import { ComplaintDrawer } from "./ComplaintDrawer";
import { columns, exportColumns } from "./columns";
import { emptyComplaint, mapApiComplaintToComplaint, Complaint } from "./data";

export default function ComplaintPage() {
  const [data, setData] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Complaint | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filterName, setFilterName] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // ---- Fetch complaints ----
  const fetchAll = async () => {
    setLoading(true);
    try {
      const response = await Get("master/complaint/list", {}, false);
      if (response.data?.success) {
        setData((response.data.data || []).map(mapApiComplaintToComplaint));
      } else {
        toasterrormsg(response.data?.message || "Failed to fetch complaints.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while fetching complaint data.");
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
        !item.complaintName.toLowerCase().includes(filterName.toLowerCase())
      )
        return false;
      if (filterStatus && item.status !== filterStatus) return false;
      return true;
    });
  }, [data, filterName, filterStatus]);

  // ---- Save (create or update) via API ----
  const handleSave = async (item: Complaint) => {
    const payload: any = {
      complaintName: item.complaintName,
      status: item.status,
    };

    try {
      if (item.id) {
        const response = await Put(
          "master/complaint/update",
          { complaintId: Number(item.id), ...payload },
          false,
        );
        if (response.data?.success) {
          toastsuccessmsg(
            response.data?.message || "Complaint updated successfully.",
          );
          fetchAll();
        } else {
          toasterrormsg(response.data?.message || "Failed to update complaint.");
        }
      } else {
        // ===== companyId localStorage se, createdType default "Super Admin" =====
        const companyId = localStorage.getItem("companyId") || "";
        payload.createdBy = Number(companyId);
        payload.createdType = "Super Admin";

        const response = await Post("master/complaint/create", payload, false);
        if (response.data?.success) {
          toastsuccessmsg(
            response.data?.message || "Complaint created successfully.",
          );
          fetchAll();
        } else {
          toasterrormsg(response.data?.message || "Failed to create complaint.");
        }
      }
    } catch (error) {
      toasterrormsg("Something went wrong while saving the complaint.");
    }
  };

  const handleDeleteOne = async (row: Complaint) => {
    try {
      const response = await Delete(
        "master/complaint/delete",
        { complaintId: Number(row.id) },
        false,
      );
      if (response.data?.success) {
        toastsuccessmsg(
          response.data?.message || "Complaint deleted successfully.",
        );
        setData((prev) => prev.filter((item) => item.id !== row.id));
      } else {
        toasterrormsg(response.data?.message || "Failed to delete complaint.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while deleting the complaint.");
    }
  };

  const handleDeleteMany = async (rows: { original: Complaint }[]) => {
    try {
      await Promise.all(
        rows.map((r) =>
          Delete(
            "master/complaint/delete",
            { complaintId: Number(r.original.id) },
            false,
          ),
        ),
      );
      const ids = new Set(rows.map((r) => r.original.id));
      setData((prev) => prev.filter((item) => !ids.has(item.id)));
      setRowSelection({});
      toastsuccessmsg("Selected complaints deleted successfully.");
    } catch (error) {
      toasterrormsg("Something went wrong while deleting complaints.");
    }
  };

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting, rowSelection },
    enableRowSelection: true,
    getRowId: (row) => row.id,
    meta: {
      openEditDrawer: (row: Complaint) => {
        setEditing(row);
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
    <Page title="Complaint Master">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Complaint Master"
          createLabel="Create Complaint"
          searchPlaceholder="Search complaints..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          onCreate={() => {
            setEditing(emptyComplaint());
            setDrawerOpen(true);
          }}
          onExportExcel={() =>
            exportToExcel(filteredData, exportColumns, "complaints")
          }
          onExportPdf={() =>
            exportToPdf(
              filteredData,
              exportColumns,
              "Complaint List",
              "complaints",
            )
          }
          filterPanel={
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Complaint"
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
                placeholder="Filter by complaint"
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
              ? "Loading complaints..."
              : "No complaints found. Click Create Complaint to add one."
          }
        />
      </div>

      <ComplaintDrawer
        isOpen={drawerOpen}
        close={() => setDrawerOpen(false)}
        complaint={editing}
        onSave={handleSave}
      />
    </Page>
  );
}