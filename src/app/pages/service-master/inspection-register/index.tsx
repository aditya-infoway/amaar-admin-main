// InspectionPage.tsx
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
import { exportToExcel, exportToPdf } from "./../shared/export";
import { MasterTable } from "./../shared/MasterTable";
import { MasterToolbar } from "./../shared/MasterToolbar";
import { createColumns, exportColumns } from "./columns";
import { Inspection, mapApiInspectionToInspection } from "./data";

export default function InspectionPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<Inspection[]>([]);
  const [loading, setLoading] = useState(true);

  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [showFilters, setShowFilters] = useState(false);

  const [filterInspectionNo, setFilterInspectionNo] = useState("");
  const [filterCustomerName, setFilterCustomerName] = useState("");
  const [filterVehicleNumber, setFilterVehicleNumber] = useState("");

  const fetchAll = async () => {
    setLoading(true);
    try {
      const response = await Get("inspection/list", {}, false);
      if (response.data?.success) {
        setData((response.data.data || []).map(mapApiInspectionToInspection));
      } else {
        toasterrormsg(response.data?.message || "Failed to fetch inspections.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while fetching inspections.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const columns = useMemo(() => createColumns(), []);

  const filteredData = useMemo(() => {
    const has = (v: string, q: string) =>
      (v || "").toLowerCase().includes(q.toLowerCase());
    return data.filter(
      (item) =>
        (!filterInspectionNo || has(item.inspectionNo, filterInspectionNo)) &&
        (!filterCustomerName || has(item.customerName, filterCustomerName)) &&
        (!filterVehicleNumber || has(item.vehicleNumber, filterVehicleNumber)),
    );
  }, [data, filterInspectionNo, filterCustomerName, filterVehicleNumber]);

  const handleDeleteOne = async (row: Inspection) => {
    try {
      const response = await Delete(
        "inspection/delete",
        { inspectionId: Number(row.id) },
        false,
      );
      if (response.data?.success) {
        toastsuccessmsg(
          response.data?.message || "Inspection deleted successfully.",
        );
        setData((prev) => prev.filter((item) => item.id !== row.id));
      } else {
        toasterrormsg(response.data?.message || "Failed to delete inspection.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while deleting the inspection.");
    }
  };

  const handleDeleteMany = async (rows: { original: Inspection }[]) => {
    try {
      await Promise.all(
        rows.map((r) =>
          Delete(
            "inspection/delete",
            { inspectionId: Number(r.original.id) },
            false,
          ),
        ),
      );
      const ids = new Set(rows.map((r) => r.original.id));
      setData((prev) => prev.filter((item) => !ids.has(item.id)));
      setRowSelection({});
      toastsuccessmsg("Selected inspections deleted successfully.");
    } catch (error) {
      toasterrormsg("Something went wrong while deleting inspections.");
    }
  };

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting, rowSelection },
    getRowId: (row) => row.id,
    meta: {
      openEditDrawer: (row: Inspection) => {
        navigate(`/service-master/inspection-register/edit/${row.id}`);
      },
        viewRow: (row: any) =>
    navigate(`/service-master/inspection-register/view/${row.id}`),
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
    <Page title="Inspection Register">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Inspection Register"
          createLabel="Create Inspection"
          searchPlaceholder="Search inspections..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          onCreate={() => navigate("/service-master/inspection-register/create")}
          onExportExcel={() =>
            exportToExcel(filteredData, exportColumns, "inspections")
          }
          onExportPdf={() =>
            exportToPdf(
              filteredData,
              exportColumns,
              "Inspection List",
              "inspections",
            )
          }
          filterPanel={
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Inspection No."
                value={filterInspectionNo}
                onChange={(e) => setFilterInspectionNo(e.target.value)}
                placeholder="Filter by inspection no."
              />
              <Input
                label="Customer Name"
                value={filterCustomerName}
                onChange={(e) => setFilterCustomerName(e.target.value)}
                placeholder="Filter by customer name"
              />
              <Input
                label="Vehicle Number"
                value={filterVehicleNumber}
                onChange={(e) => setFilterVehicleNumber(e.target.value)}
                placeholder="Filter by vehicle number"
              />
            </div>
          }
        />

        <MasterTable
          table={table}
          columnCount={columns.length}
          emptyMessage={
            loading
              ? "Loading inspections..."
              : "No inspections found. Click Create Inspection to add one."
          }
        />
      </div>
    </Page>
  );
}