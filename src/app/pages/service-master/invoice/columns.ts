import { ColumnDef } from "@tanstack/react-table";
import { SelectCell, SelectHeader } from "@/components/shared/table/SelectCheckbox";
import { createRowActions } from "../shared/createRowActions";
import { TextCell } from "../shared/tableCells";
import { ExportColumn } from "../shared/export";
import { Invoice } from "./data";

const RowActions = createRowActions<Invoice>("invoice", {
  withView: true,
  withPrint: true,
    withPrint2: true,
  edit: false,
  delete: false,
});

const fmtDate = (value?: string) => {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}`;
};

export const columns: ColumnDef<Invoice>[] = [
  { id: "select", header: SelectHeader, cell: SelectCell, enableSorting: false },
  { id: "invoiceNo", accessorKey: "invoiceNo", header: "Invoice No.", cell: TextCell },
  {
    id: "invoiceDate",
    accessorFn: (row) => fmtDate(row.invoiceDate),
    header: "Invoice Date",
    cell: TextCell,
  },
  { id: "jobCardNo", accessorKey: "jobCardNo", header: "Job Card No.", cell: TextCell },
  { id: "partyName", accessorKey: "partyName", header: "Party Name", cell: TextCell },
  { id: "terms", accessorKey: "terms", header: "Terms", cell: TextCell },
  { id: "labourAmount", accessorKey: "labourAmount", header: "Labour Amount", cell: TextCell },
  { id: "partsAmount", accessorKey: "partsAmount", header: "Parts Amount", cell: TextCell },
  { id: "cgstAmount", accessorKey: "cgstAmount", header: "CGST", cell: TextCell },
  { id: "sgstAmount", accessorKey: "sgstAmount", header: "SGST", cell: TextCell },
  { id: "igstAmount", accessorKey: "igstAmount", header: "IGST", cell: TextCell },
  { id: "totalAmount", accessorKey: "totalAmount", header: "Total Amount", cell: TextCell },
  { id: "status", accessorKey: "status", header: "Status", cell: TextCell },
  { id: "createdBy", accessorKey: "createdBy", header: "Created By", cell: TextCell },
  { id: "createdType", accessorKey: "createdType", header: "Created Type", cell: TextCell },
  { id: "actions", header: "Actions", cell: RowActions, enableSorting: false },
];

export const exportColumns: ExportColumn<Invoice>[] = [
  { key: "invoiceNo", header: "Invoice No." },
  { key: "invoiceDate", header: "Invoice Date", format: (v: unknown) => fmtDate(v as string) },
  { key: "jobCardNo", header: "Job Card No." },
  { key: "partyName", header: "Party Name" },
  { key: "terms", header: "Terms" },
  { key: "labourAmount", header: "Labour Amount" },
  { key: "partsAmount", header: "Parts Amount" },
  { key: "cgstAmount", header: "CGST" },
  { key: "sgstAmount", header: "SGST" },
  { key: "igstAmount", header: "IGST" },
  { key: "totalAmount", header: "Total Amount" },
  { key: "status", header: "Status" },
  { key: "createdBy", header: "Created By" },
  { key: "createdType", header: "Created Type" },
];