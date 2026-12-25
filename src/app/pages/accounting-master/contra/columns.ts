import { createElement } from "react";
import { CellContext, ColumnDef } from "@tanstack/react-table";
import { EyeIcon } from "@heroicons/react/24/outline";
import { Button } from "@/components/ui";
import { URL as API_URL } from "@/ApiHelper";

import {
  SelectCell,
  SelectHeader,
} from "@/components/shared/table/SelectCheckbox";
// import { createRowActions } from "../shared/createRowActions";
import { TextCell } from "../shared/tableCells";
import { ExportColumn } from "../shared/export";
import { Contra } from "../shared/types";

// const RowActions = createRowActions<Contra>("contra");
const FILE_BASE_URL = API_URL.localurl.replace(/\/$/, ""); // http://localhost:8001

const ProofCell = (info: CellContext<Contra, unknown>) => {
  const proof = info.getValue<string>();

  return createElement(
    Button,
    {
      isIcon: true,
      variant: "flat",
      className: "size-7 rounded-full",
      disabled: !proof,
      title: proof ? "View payment proof" : "No proof uploaded",
      onClick: () =>
        window.open(
          `${FILE_BASE_URL}/${proof!.replace(/^\//, "")}`,
          "_blank",
          "noopener,noreferrer",
        ),
    },
    createElement(EyeIcon, { className: "size-4" }),
  );
};
export const columns: ColumnDef<Contra>[] = [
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
    id: "account",
    accessorKey: "account",
    header: "Cash/Bank Account",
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
  //   id: "type",
  //   accessorKey: "type",
  //   header: "Type",
  //   cell: (info) => <span className="capitalize">{info.getValue<string>()}</span>,
  // },
  {
  id: "type",
  accessorKey: "type",
  header: "type",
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
  id: "paymentProof",
  accessorKey: "paymentProof",
  header: "Proof",
  cell: ProofCell,
  enableSorting: false,
},
  // {
  //   id: "actions",
  //   header: "Actions",
  //   cell: RowActions,
  //   enableSorting: false,
  // },
];

export const exportColumns: ExportColumn<Contra>[] = [
  { key: "voucherNo", header: "Voucher No" },
  { key: "account", header: "Cash/Bank Account" },
  { key: "oppAccount", header: "Opp. Account" },
  { key: "amount", header: "Amount" },
  { key: "type", header: "Type" },
  {
    key: "date",
    header: "Date",
    format: (value: unknown) =>
      value ? new Date(value as string).toLocaleDateString() : "",
  },
];