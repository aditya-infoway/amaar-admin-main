// columns.tsx
import { ColumnDef } from "@tanstack/react-table";
import {
  SelectCell,
  SelectHeader,
} from "@/components/shared/table/SelectCheckbox";
import { createRowActions } from "./../shared/createRowActions";
import { TextCell } from "./../shared/tableCells";
import { ExportColumn } from "./../shared/export";
import { Inspection } from "./data";;

const RowActions = createRowActions<Inspection>("inspection");

const fmtDateTime = (value?: string) => {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

export const createColumns = (): ColumnDef<Inspection>[] => [
  { id: "select", header: SelectHeader, cell: SelectCell, enableSorting: false },
  {
    id: "srNo",
    header: "Sr No.",
    cell: ({ row }) => row.index + 1,
    enableSorting: false,
  },
  {
    id: "inspectionNo",
    accessorKey: "inspectionNo",
    header: "Inspection No.",
    cell: TextCell,
  },
  {
    id: "inspectionDateTime",
    accessorFn: (row) => fmtDateTime(row.inspectionDateTime),
    header: "Date & Time",
    cell: TextCell,
  },
  {
    id: "customerName",
    accessorKey: "customerName",
    header: "Customer Name",
    cell: TextCell,
  },
  {
    id: "vehicleNumber",
    accessorKey: "vehicleNumber",
    header: "Vehicle Number",
    cell: TextCell,
  },
  {
    id: "vehicleModel",
    accessorKey: "vehicleModel",
    header: "Vehicle Model",
    cell: TextCell,
  },
  {
    id: "kmReading",
    accessorKey: "kmReading",
    header: "KM Reading",
    cell: TextCell,
  },
  {
    id: "oilLeakage",
    accessorKey: "oilLeakage",
    header: "Oil Leakage",
    cell: TextCell,
  },
  {
    id: "createdBy",
    accessorKey: "createdBy",
    header: "Created By",
    cell: TextCell,
  },
  {
    id: "actions",
    header: "Actions",
    cell: RowActions,
    enableSorting: false,
  },
];

export const exportColumns: ExportColumn<Inspection>[] = [
  { key: "inspectionNo", header: "Inspection No." },
  {
    key: "inspectionDateTime",
    header: "Date & Time",
    format: (v: unknown) => fmtDateTime(v as string),
  },
  { key: "customerName", header: "Customer Name" },
  { key: "vehicleNumber", header: "Vehicle Number" },
  { key: "vehicleModel", header: "Vehicle Model" },
  { key: "kmReading", header: "KM Reading" },
  { key: "oilLeakage", header: "Oil Leakage" },
  { key: "createdBy", header: "Created By" },
];