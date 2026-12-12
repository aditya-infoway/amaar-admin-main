import { ColumnDef } from "@tanstack/react-table";
import { SelectCell, SelectHeader } from "@/components/shared/table/SelectCheckbox";
// import { createRowActions } from "../shared/createRowActions";
import { TextCell } from "../shared/tableCells";
import { ExportColumn } from "../shared/export";
import { JobCardClose } from "./data";

// const RowActions = createRowActions<JobCardClose>("jobcardclose");

const fmtDate = (value?: string) => {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}`;
};

export const columns: ColumnDef<JobCardClose>[] = [
  { id: "select", header: SelectHeader, cell: SelectCell, enableSorting: false },
//   { id: "closeNo", accessorKey: "closeNo", header: "Close No.", cell: TextCell },
  { id: "closeDate", accessorFn: (r) => fmtDate(r.closeDate), header: "Close Date", cell: TextCell },
  { id: "jobCardNo", accessorKey: "jobCardNo", header: "Job Card No.", cell: TextCell },
  { id: "totalItems", accessorKey: "totalItems", header: "Parts Items", cell: TextCell },
  { id: "totalQty", accessorKey: "totalQty", header: "Parts Qty", cell: TextCell },
  { id: "labourTotal", accessorKey: "labourTotal", header: "Labour Total", cell: TextCell },
  { id: "createdBy", accessorKey: "createdBy", header: "Created By", cell: TextCell },
//   { id: "actions", header: "Actions", cell: RowActions, enableSorting: false },
];

export const exportColumns: ExportColumn<JobCardClose>[] = [
  { key: "closeNo", header: "Close No." },
  { key: "closeDate", header: "Close Date", format: (v: unknown) => fmtDate(v as string) },
  { key: "jobCardNo", header: "Job Card No." },
  { key: "totalItems", header: "Parts Items" },
  { key: "totalQty", header: "Parts Qty" },
  { key: "labourTotal", header: "Labour Total" },
  { key: "createdBy", header: "Created By" },
];