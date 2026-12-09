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
// import { statusOptions } from "../shared/constants";
import { ServiceTypeDrawer } from "./ServiceTypeDrawer";
import { columns, exportColumns } from "./columns";
import {
  emptyServiceType,
  mapApiServiceTypeToServiceType,
  ServiceType,
} from "./data";

export default function ServiceTypePage() {
  const [data, setData] = useState<ServiceType[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceType | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filterName, setFilterName] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const jobCardStatusFilterOptions = [
    { id: "", label: "All" },
    { id: "Open", label: "Open" },
    { id: "In Progress", label: "In Progress" },
    { id: "On Hold", label: "On Hold" },
    { id: "Completed", label: "Completed" },
    { id: "Closed", label: "Closed" },
  ];
  // ---- Fetch service types ----
  const fetchAll = async () => {
    setLoading(true);
    try {
      const response = await Get("master/servicetype/list", {}, false);
      if (response.data?.success) {
        setData((response.data.data || []).map(mapApiServiceTypeToServiceType));
      } else {
        toasterrormsg(
          response.data?.message || "Failed to fetch service types.",
        );
      }
    } catch (error) {
      toasterrormsg("Something went wrong while fetching service type data.");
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
        !item.serviceTypeName.toLowerCase().includes(filterName.toLowerCase())
      )
        return false;
      if (filterStatus && item.status !== filterStatus) return false;
      return true;
    });
  }, [data, filterName, filterStatus]);

  // ---- Save (create or update) via API ----
  const handleSave = async (item: ServiceType) => {
    const payload: any = {
      serviceTypeName: item.serviceTypeName,
      status: item.status,
    };

    try {
      if (item.id) {
        const response = await Put(
          "master/servicetype/update",
          { serviceTypeId: Number(item.id), ...payload },
          false,
        );
        if (response.data?.success) {
          toastsuccessmsg(
            response.data?.message || "Service type updated successfully.",
          );
          fetchAll();
        } else {
          toasterrormsg(
            response.data?.message || "Failed to update service type.",
          );
        }
      } else {
        // ===== companyId localStorage se, createdType default "Super Admin" =====
        const companyId = localStorage.getItem("companyId") || "";
        payload.createdBy = Number(companyId);
        payload.createdType = "Super Admin";

        const response = await Post(
          "master/servicetype/create",
          payload,
          false,
        );
        if (response.data?.success) {
          toastsuccessmsg(
            response.data?.message || "Service type created successfully.",
          );
          fetchAll();
        } else {
          toasterrormsg(
            response.data?.message || "Failed to create service type.",
          );
        }
      }
    } catch (error) {
      toasterrormsg("Something went wrong while saving the service type.");
    }
  };

  const handleDeleteOne = async (row: ServiceType) => {
    try {
      const response = await Delete(
        "master/servicetype/delete",
        { serviceTypeId: Number(row.id) },
        false,
      );
      if (response.data?.success) {
        toastsuccessmsg(
          response.data?.message || "Service type deleted successfully.",
        );
        setData((prev) => prev.filter((item) => item.id !== row.id));
      } else {
        toasterrormsg(
          response.data?.message || "Failed to delete service type.",
        );
      }
    } catch (error) {
      toasterrormsg("Something went wrong while deleting the service type.");
    }
  };

  const handleDeleteMany = async (rows: { original: ServiceType }[]) => {
    try {
      await Promise.all(
        rows.map((r) =>
          Delete(
            "master/servicetype/delete",
            { serviceTypeId: Number(r.original.id) },
            false,
          ),
        ),
      );
      const ids = new Set(rows.map((r) => r.original.id));
      setData((prev) => prev.filter((item) => !ids.has(item.id)));
      setRowSelection({});
      toastsuccessmsg("Selected service types deleted successfully.");
    } catch (error) {
      toasterrormsg("Something went wrong while deleting service types.");
    }
  };

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting, rowSelection },
    enableRowSelection: true,
    getRowId: (row) => row.id,
    meta: {
      openEditDrawer: (row: ServiceType) => {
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
    <Page title="Service Type">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Service Type"
          createLabel="Create Service Type"
          searchPlaceholder="Search service types..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          onCreate={() => {
            setEditing(emptyServiceType());
            setDrawerOpen(true);
          }}
          onExportExcel={() =>
            exportToExcel(filteredData, exportColumns, "service-types")
          }
          onExportPdf={() =>
            exportToPdf(
              filteredData,
              exportColumns,
              "Service Type List",
              "service-types",
            )
          }
          filterPanel={
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Service Name"
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
                placeholder="Filter by name"
              />
              <Listbox
                data={jobCardStatusFilterOptions}
                value={
                  jobCardStatusFilterOptions.find(
                    (item) => item.id === filterStatus,
                  ) || jobCardStatusFilterOptions[0]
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
              ? "Loading service types..."
              : "No service types found. Click Create Service Type to add one."
          }
        />
      </div>

      <ServiceTypeDrawer
        isOpen={drawerOpen}
        close={() => setDrawerOpen(false)}
        serviceType={editing}
        onSave={handleSave}
      />
    </Page>
  );
}
