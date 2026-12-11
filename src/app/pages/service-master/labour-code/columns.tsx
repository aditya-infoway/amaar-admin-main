import { ColumnDef } from "@tanstack/react-table";

import {
  SelectCell,
  SelectHeader,
} from "@/components/shared/table/SelectCheckbox";
import { createRowActions } from "../shared/createRowActions";
import { StatusCell, TextCell } from "../shared/tableCells";
import { ExportColumn } from "../shared/export";
import {
  getOptionLabel,
  labourCategoryOptions,
  labourDepartmentOptions,
  labourRateTypeOptions,
  labourUnitOptions,
  labourVehicleTypeOptions,
  LabourCode,
} from "./data";

const RowActions = createRowActions<LabourCode>("labourcode");

const vehicleLabels = (ids: string[]) =>
  ids.length
    ? ids.map((v) => getOptionLabel(labourVehicleTypeOptions, v)).join(", ")
    : "—";

export const columns: ColumnDef<LabourCode>[] = [
  {
    id: "select",
    header: SelectHeader,
    cell: SelectCell,
    enableSorting: false,
  },
  {
    id: "labourId",
    accessorFn: (row) => row.labourId || "—",
    header: "Labour ID",
    cell: TextCell,
  },
  {
    id: "labourCode",
    accessorKey: "labourCode",
    header: "Labour Code",
    cell: TextCell,
  },
  {
    id: "labourName",
    accessorKey: "labourName",
    header: "Labour Name",
    cell: TextCell,
  },
  {
  id: "hsnCode",
  accessorKey: "hsnCode",
  header: "HSN Code",
  cell: TextCell,
},
  {
    id: "labourCategory",
    accessorFn: (row) =>
      getOptionLabel(labourCategoryOptions, row.labourCategory),
    header: "Category",
    cell: TextCell,
  },
  {
    id: "department",
    accessorFn: (row) =>
      getOptionLabel(labourDepartmentOptions, row.department),
    header: "Department",
    cell: TextCell,
  },
  {
    id: "vehicleTypes",
    accessorFn: (row) => vehicleLabels(row.vehicleTypes),
    header: "Vehicle Type",
    cell: TextCell,
  },
  {
    id: "labourUnit",
    accessorFn: (row) => getOptionLabel(labourUnitOptions, row.labourUnit),
    header: "Unit",
    cell: TextCell,
  },
  {
    id: "rateType",
    accessorFn: (row) => getOptionLabel(labourRateTypeOptions, row.rateType),
    header: "Rate Type",
    cell: TextCell,
  },
  {
  id: "labourCharge",
  accessorFn: (row) => `₹${row.labourCharge}`,
  header: "Labour Charge",
  cell: TextCell,
},
  {
    id: "taxPercent",
    accessorFn: (row) => `${row.taxPercent}%`,
    header: "Tax",
    cell: TextCell,
  },
  {
    id: "createdBy",
    accessorKey: "createdBy",
    header: "Created By",
    cell: TextCell,
  },
  {
    id: "createdType",
    accessorKey: "createdType",
    header: "Created Type",
    cell: TextCell,
  },

  {
    id: "createdAt",
    accessorKey: "createdAt",
    header: "Created On",
    cell: (info) => {
      const value = info.getValue<string>();
      if (!value) return "—";
      const date = new Date(value);
      return `${String(date.getDate()).padStart(2, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${date.getFullYear()}`;
    },
  },
  {
    id: "status",
    accessorKey: "status",
    header: "Status",
    cell: StatusCell,
  },
  {
    id: "actions",
    header: "Actions",
    cell: RowActions,
    enableSorting: false,
  },
];

export const exportColumns: ExportColumn<LabourCode>[] = [
  { key: "labourId", header: "Labour ID" },
  { key: "labourCode", header: "Labour Code" },
  { key: "labourName", header: "Labour Name" },
  { key: "hsnCode", header: "HSN Code" },
  {
    key: "labourCategory",
    header: "Category",
    format: (v: unknown) => getOptionLabel(labourCategoryOptions, String(v)),
  },
  {
    key: "department",
    header: "Department",
    format: (v: unknown) => getOptionLabel(labourDepartmentOptions, String(v)),
  },
  {
    key: "vehicleTypes",
    header: "Vehicle Type",
    format: (v: unknown) => vehicleLabels((v as string[]) || []),
  },
  {
    key: "labourUnit",
    header: "Unit",
    format: (v: unknown) => getOptionLabel(labourUnitOptions, String(v)),
  },
  {
    key: "rateType",
    header: "Rate Type",
    format: (v: unknown) => getOptionLabel(labourRateTypeOptions, String(v)),
  },
  { key: "labourCharge", header: "Labour Charge", format: (v: unknown) => `₹${v}` },
  { key: "taxPercent", header: "Tax", format: (v: unknown) => `${v}%` },
  { key: "createdBy", header: "Created By" },
  { key: "createdType", header: "Created Type" },
  {
    key: "createdAt",
    header: "Created On",
    format: (value: unknown) =>
      value ? new Date(value as string).toLocaleDateString() : "",
  },
  {
    key: "status",
    header: "Status",
    format: (value: unknown) =>
      String(value).toLowerCase() === "active" ? "Active" : "Inactive",
  },
];
