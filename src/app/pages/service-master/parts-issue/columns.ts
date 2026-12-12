// src/pages/service-master/parts-issue/columns.tsx
import { ColumnDef } from "@tanstack/react-table";
import {
  SelectCell,
  SelectHeader,
} from "@/components/shared/table/SelectCheckbox";
// import { createRowActions } from "../shared/createRowActions"; // Remove this
import { TextCell } from "../shared/tableCells";
import { ExportColumn } from "../shared/export";
import { PartsIssue } from "./data";
import { PartsIssueRowActions } from "./PartsIssueRowActions"; // Import new local component

// const RowActions = createRowActions<PartsIssue>("partsissue"); // Remove this

const fmtDate = (value?: string) => {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}`;
};

export const columns: ColumnDef<PartsIssue>[] = [
  {
    id: "select",
    header: SelectHeader,
    cell: SelectCell,
    enableSorting: false,
  },
  {
    id: "jobCardNo",
    accessorKey: "jobCardNo",
    header: "Job Card No.",
    cell: TextCell,
  },
  {
    id: "totalItems",
    accessorKey: "totalItems",
    header: "Total Items",
    cell: TextCell,
  },
  {
    id: "totalQty",
    accessorKey: "totalQty",
    header: "Total Qty",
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
    accessorFn: (row) => fmtDate(row.createdAt),
    header: "Created On",
    cell: TextCell,
  },
  // Use the local component here
  {
    id: "actions",
    header: "Actions",
    cell: PartsIssueRowActions,
    enableSorting: false,
  },
];

export const exportColumns: ExportColumn<PartsIssue>[] = [
  { key: "jobCardNo", header: "Job Card No." },
  { key: "totalItems", header: "Total Items" },
  { key: "totalQty", header: "Total Qty" },
  { key: "createdBy", header: "Created By" },
  { key: "createdType", header: "Created Type" },
  {
    key: "createdAt",
    header: "Created On",
    format: (v: unknown) => fmtDate(v as string),
  },
];
