import { createElement } from "react";
import { CellContext, ColumnDef } from "@tanstack/react-table";
import { EyeIcon, PrinterIcon } from "@heroicons/react/24/outline";
import { URL as API_URL } from "@/ApiHelper";
import type { MouseEvent } from "react";
import {
  SelectCell,
  SelectHeader,
} from "@/components/shared/table/SelectCheckbox";
// import { createRowActions } from "../shared/createRowActions";
import { TextCell } from "../shared/tableCells";
import { ExportColumn } from "../shared/export";
import { CashReceipt } from "../shared/types";

// const RowActions = createRowActions<CashReceipt>("cashReceipt");
const TYPE_BADGE_STYLES: Record<string, string> = {
  CR: "bg-indigo-100 text-indigo-700",
  SICR: "bg-amber-100 text-amber-700",
  // naya code aaye to yahin ek line add karo
};

const TypeCell = (info: CellContext<CashReceipt, unknown>) => {
  const type = info.getValue<string>() || "—";
  const style = TYPE_BADGE_STYLES[type] || "bg-slate-100 text-slate-700";

  return createElement(
    "span",
    { className: `rounded-full px-2 py-0.5 text-xs font-medium ${style}` },
    type,
  );
};
// TODO: apna actual print logic yahan lagao
const FILE_BASE_URL = API_URL.localurl.replace(/\/$/, ""); // http://localhost:8001

const ACTION_BTN_CLASS =
  "rounded-md p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-primary-600 disabled:cursor-not-allowed disabled:opacity-30 dark:text-dark-200 dark:hover:bg-dark-600";

const ActionsCell = (info: CellContext<CashReceipt, unknown>) => {
  const proof = info.row.original.paymentProof;

  return createElement(
    "div",
    { className: "flex items-center gap-2" },
    // View proof
    createElement(
      "button",
      {
        type: "button",
        title: proof ? "View payment proof" : "No proof uploaded",
        "aria-label": "View payment proof",
        disabled: !proof,
        onClick: (e: MouseEvent) => {
          e.stopPropagation();
          window.open(
            `${FILE_BASE_URL}/${proof!.replace(/^\//, "")}`,
            "_blank",
            "noopener,noreferrer",
          );
        },
        className: ACTION_BTN_CLASS,
      },
      createElement(EyeIcon, { className: "size-5" }),
    ),
    // Print
    createElement(
      "button",
      {
        type: "button",
        title: "Print",
        "aria-label": "Print",
        onClick: (e: MouseEvent) => {
          e.stopPropagation();
          (info.table.options.meta as any)?.printRow?.(info.row.original);
        },
        className: ACTION_BTN_CLASS,
      },
      createElement(PrinterIcon, { className: "size-5" }),
    ),
  );
};

export const columns: ColumnDef<CashReceipt>[] = [
  {
    id: "select",
    header: SelectHeader,
    cell: SelectCell,
    enableSorting: false,
  },
  {
    id: "voucherNo",
    accessorKey: "voucherNo",
    header: "Voucher No",
    cell: TextCell,
  },
  {
    id: "type",
    accessorKey: "type",
    header: "Type",
    cell: TypeCell,
    enableSorting: false,
  },
  {
    id: "cashAccount",
    accessorKey: "cashAccount",
    header: "Cash Account",
    cell: TextCell,
  },
  {
    id: "oppAccount",
    accessorKey: "oppAccount",
    header: "Opp. Account",
    cell: TextCell,
  },
  {
    id: "amount",
    accessorKey: "amount",
    header: "Amount",
    cell: TextCell,
  },
  // {
  //   id: "receiptMode",
  //   accessorKey: "receiptMode",
  //   header: "Mode",
  //   cell: (info) => <span className="uppercase">{info.getValue<string>()}</span>,
  // },
  {
    id: "paymentMode",
    accessorKey: "paymentMode",
    header: "Mode",
    cell: (info) => String(info.getValue() ?? "").toUpperCase(),
  },
  {
    id: "date",
    accessorKey: "date",
    header: "Date",
    cell: (info) => {
      const value = info.getValue<string>();
      return value ? new Date(value).toLocaleDateString() : "—";
    },
  },
  {
    id: "actions",
    header: "Actions",
    cell: ActionsCell,
    enableSorting: false,
  },
];

export const exportColumns: ExportColumn<CashReceipt>[] = [
  { key: "voucherNo", header: "Voucher No" },
  { key: "type", header: "Type" },
  { key: "cashAccount", header: "Cash Account" },
  { key: "oppAccount", header: "Opp. Account" },
  { key: "amount", header: "Amount" },
  { key: "paymentMode", header: "Mode" },
  {
    key: "date",
    header: "Date",
    format: (value: unknown) =>
      value ? new Date(value as string).toLocaleDateString() : "",
  },
];
