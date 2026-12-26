import { ColumnDef } from "@tanstack/react-table";
import { SelectCell, SelectHeader } from "@/components/shared/table/SelectCheckbox";
import { createRowActions } from "../shared/createRowActions";
import { TextCell } from "../shared/tableCells";
import { RfqListRow } from "./data";
import { ExportColumn } from "../shared/export";

const RowActions = createRowActions<RfqListRow>("RFQ", {
  delete: false,
});

export const columns: ColumnDef<RfqListRow>[] = [
  {
    id: "select",
    header: SelectHeader,
    cell: SelectCell,
    enableSorting: false,
  },
  { id: "rfqNumber", accessorKey: "rfqNumber", header: "RFQ Number", cell: TextCell },
  { id: "rfqDate", accessorKey: "rfqDate", header: "RFQ Date", cell: TextCell },
  { id: "indentNo", accessorKey: "indentNo", header: "Indent No.", cell: TextCell },
  { id: "totalItems", accessorKey: "totalItems", header: "Total Items", cell: TextCell },
  { id: "status", accessorKey: "status", header: "Status", cell: TextCell },
  { id: "createdBy", accessorKey: "createdBy", header: "Created By", cell: TextCell },
  { id: "createdType", accessorKey: "createdType", header: "Created Type", cell: TextCell },
  {
    id: "actions",
    header: "Actions",
    cell: RowActions,
    enableSorting: false,
  },
];

export const exportColumns: ExportColumn<RfqListRow>[] = [
  { key: "rfqNumber", header: "RFQ Number" },
  { key: "rfqDate", header: "RFQ Date" },
  { key: "indentNo", header: "Indent No." },
  { key: "totalItems", header: "Total Items" },
  { key: "createdBy", header: "Created By" },
  { key: "createdType", header: "Created Type" },
  { key: "status", header: "Status" },
];