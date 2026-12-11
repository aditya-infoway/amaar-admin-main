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
import { LabourCodeDrawer } from "./LabourCodeDrawer";
import { columns, exportColumns } from "./columns";
import {
  emptyLabourCode,
  labourCategoryOptions,
  mapApiLabourCodeToLabourCode,
  LabourCode,
} from "./data";

const ALL = { id: "", label: "All" };

export default function LabourCodePage() {
  const [data, setData] = useState<LabourCode[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<LabourCode | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filterName, setFilterName] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // ---- Fetch labour codes ----
  const fetchAll = async () => {
    setLoading(true);
    try {
      const response = await Get("master/labourcode/list", {}, false);
      if (response.data?.success) {
        setData((response.data.data || []).map(mapApiLabourCodeToLabourCode));
      } else {
        toasterrormsg(
          response.data?.message || "Failed to fetch labour codes.",
        );
      }
    } catch (error) {
      toasterrormsg("Something went wrong while fetching labour code data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      if (filterName) {
        const q = filterName.toLowerCase();
        if (
          !item.labourName.toLowerCase().includes(q) &&
          !item.labourCode.toLowerCase().includes(q)
        )
          return false;
      }
      if (filterCategory && item.labourCategory !== filterCategory)
        return false;
      if (filterStatus && item.status !== filterStatus) return false;
      return true;
    });
  }, [data, filterName, filterCategory, filterStatus]);

  // ---- Save (create or update) via API ----
  const handleSave = async (item: LabourCode) => {
    const payload: any = {
      labourCode: item.labourCode,
        hsnCode: item.hsnCode,
      labourName: item.labourName,
      labourCategory: item.labourCategory,
      department: item.department,
      vehicleTypes: item.vehicleTypes.join(","),
      labourUnit: item.labourUnit,
      rateType: item.rateType,
      labourCharge: Number(item.labourCharge),
      taxPercent: Number(item.taxPercent),
      status: item.status,
    };

    try {
      if (item.id) {
        const response = await Put(
          "master/labourcode/update",
          { labourCodeId: Number(item.id), ...payload },
          false,
        );
        if (response.data?.success) {
          toastsuccessmsg(
            response.data?.message || "Labour code updated successfully.",
          );
          fetchAll();
        } else {
          toasterrormsg(
            response.data?.message || "Failed to update labour code.",
          );
        }
      } else {
        // ===== companyId localStorage se, createdType default "Super Admin" =====
        const companyId = localStorage.getItem("companyId") || "";
        payload.createdBy = Number(companyId);
        payload.createdType = "Super Admin";
       payload.financialYearId = Number(
          localStorage.getItem("financialYearId") || 0,
        );
        payload.labourId = item.labourId;
        const response = await Post("master/labourcode/create", payload, false);
        if (response.data?.success) {
          toastsuccessmsg(
            response.data?.message || "Labour code created successfully.",
          );
          fetchAll();
        } else {
          toasterrormsg(
            response.data?.message || "Failed to create labour code.",
          );
        }
      }
    } catch (error) {
      toasterrormsg("Something went wrong while saving the labour code.");
    }
  };

  const handleDeleteOne = async (row: LabourCode) => {
    try {
      const response = await Delete(
        "master/labourcode/delete",
        { labourCodeId: Number(row.id) },
        false,
      );
      if (response.data?.success) {
        toastsuccessmsg(
          response.data?.message || "Labour code deleted successfully.",
        );
        setData((prev) => prev.filter((item) => item.id !== row.id));
      } else {
        toasterrormsg(
          response.data?.message || "Failed to delete labour code.",
        );
      }
    } catch (error) {
      toasterrormsg("Something went wrong while deleting the labour code.");
    }
  };

  const handleDeleteMany = async (rows: { original: LabourCode }[]) => {
    try {
      await Promise.all(
        rows.map((r) =>
          Delete(
            "master/labourcode/delete",
            { labourCodeId: Number(r.original.id) },
            false,
          ),
        ),
      );
      const ids = new Set(rows.map((r) => r.original.id));
      setData((prev) => prev.filter((item) => !ids.has(item.id)));
      setRowSelection({});
      toastsuccessmsg("Selected labour codes deleted successfully.");
    } catch (error) {
      toasterrormsg("Something went wrong while deleting labour codes.");
    }
  };

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting, rowSelection },
    enableRowSelection: true,
    getRowId: (row) => row.id,
    meta: {
      openEditDrawer: (row: LabourCode) => {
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

  const categoryFilterOptions = [ALL, ...labourCategoryOptions];
  const statusFilterOptions = [ALL, ...statusOptions];

  return (
    <Page title="Labour Code">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Labour Code"
          createLabel="Create Labour Code"
          searchPlaceholder="Search labour codes..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          onCreate={() => {
            setEditing(emptyLabourCode());
            setDrawerOpen(true);
          }}
          onExportExcel={() =>
            exportToExcel(filteredData, exportColumns, "labour-codes")
          }
          onExportPdf={() =>
            exportToPdf(
              filteredData,
              exportColumns,
              "Labour Code List",
              "labour-codes",
            )
          }
          filterPanel={
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Labour Code / Name"
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
                placeholder="Filter by code or name"
              />
              <Listbox
                data={categoryFilterOptions}
                value={
                  categoryFilterOptions.find(
                    (item) => item.id === filterCategory,
                  ) || ALL
                }
                onChange={(item) => setFilterCategory(item.id)}
                label="Category"
                placeholder="All categories"
                displayField="label"
              />
              <Listbox
                data={statusFilterOptions}
                value={
                  statusFilterOptions.find(
                    (item) => item.id === filterStatus,
                  ) || ALL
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
              ? "Loading labour codes..."
              : "No labour codes found. Click Create Labour Code to add one."
          }
        />
      </div>

      <LabourCodeDrawer
        isOpen={drawerOpen}
        close={() => setDrawerOpen(false)}
        labourCode={editing}
        onSave={handleSave}
      />
    </Page>
  );
}