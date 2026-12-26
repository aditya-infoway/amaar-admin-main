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
import { UomDrawer } from "./UomDrawer.tsx"; // file ka naam UomDrawer.tsx kiya ho to "./UomDrawer"
import { columns, exportColumns } from "./columns";
import { emptyUom, mapApiUomToUom, Uom } from "./data";

export default function UomPage() {
  const [data, setData] = useState<Uom[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Uom | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filterName, setFilterName] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // ---- Fetch UOMs ----
  const fetchAll = async () => {
    setLoading(true);
    try {
      const response = await Get("master/uom/list", {}, false); // apni UOM list API
      if (response.data?.success) {
        setData((response.data.data || []).map(mapApiUomToUom));
      } else {
        toasterrormsg(response.data?.message || "Failed to fetch units.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while fetching unit data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      if (
        filterName &&
        !item.uomName.toLowerCase().includes(filterName.toLowerCase())
      ) {
        return false;
      }

      if (filterStatus && item.status !== filterStatus) {
        return false;
      }

      return true;
    });
  }, [data, filterName, filterStatus]);

  // ---- Save (create or update) ----
  const handleSave = async (item: Uom) => {
    const payload: any = {
      uomName: item.uomName,
      status: item.status,
    };

    try {
      if (item.id) {
        const response = await Put(
          "master/uom/update",
          { uomId: Number(item.id), ...payload },
          false,
        );
        if (response.data?.success) {
          toastsuccessmsg(
            response.data?.message || "Unit updated successfully.",
          );
          fetchAll();
        } else {
          toasterrormsg(response.data?.message || "Failed to update unit.");
        }
      } else {
        const companyId = localStorage.getItem("companyId") || "";
        payload.createdBy = Number(companyId);
        payload.createdType = "Super Admin";

        const response = await Post("master/uom/create", payload, false);
        if (response.data?.success) {
          toastsuccessmsg(
            response.data?.message || "Unit created successfully.",
          );
          fetchAll();
        } else {
          toasterrormsg(response.data?.message || "Failed to create unit.");
        }
      }
    } catch (error) {
      toasterrormsg("Something went wrong while saving the unit.");
    }
  };

  const handleDeleteOne = async (row: Uom) => {
    try {
      const response = await Delete(
        "master/uom/delete",
        { uomId: Number(row.id) },
        false,
      );
      if (response.data?.success) {
        toastsuccessmsg(
          response.data?.message || "Unit deleted successfully.",
        );
        setData((prev) => prev.filter((item) => item.id !== row.id));
      } else {
        toasterrormsg(response.data?.message || "Failed to delete unit.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while deleting the unit.");
    }
  };

  const handleDeleteMany = async (rows: { original: Uom }[]) => {
    try {
      await Promise.all(
        rows.map((r) =>
          Delete("master/uom/delete", { uomId: Number(r.original.id) }, false),
        ),
      );
      const ids = new Set(rows.map((r) => r.original.id));
      setData((prev) => prev.filter((item) => !ids.has(item.id)));
      setRowSelection({});
      toastsuccessmsg("Selected units deleted successfully.");
    } catch (error) {
      toasterrormsg("Something went wrong while deleting units.");
    }
  };

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting, rowSelection },
    enableRowSelection: true,
    getRowId: (row) => row.id,
    meta: {
      openEditDrawer: (row: Uom) => {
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
    <Page title="Unit / UOM">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Unit / UOM"
          createLabel="Create Unit / UOM"
          searchPlaceholder="Search units..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          onCreate={() => {
            setEditing(emptyUom());
            setDrawerOpen(true);
          }}
          onExportExcel={() => exportToExcel(filteredData, exportColumns, "uom")}
          onExportPdf={() =>
            exportToPdf(filteredData, exportColumns, "Unit / UOM List", "uom")
          }
          filterPanel={
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Unit / UOM Name"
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
              ? "Loading units..."
              : "No units found. Click Create Unit / UOM to add one."
          }
        />
      </div>

      <UomDrawer
        isOpen={drawerOpen}
        close={() => setDrawerOpen(false)}
        uom={editing}
        onSave={handleSave}
      />
    </Page>
  );
}