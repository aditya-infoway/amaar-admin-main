// columns.tsx
import { ColumnDef } from "@tanstack/react-table";
import { createElement } from "react";

import {
  SelectCell,
  SelectHeader,
} from "@/components/shared/table/SelectCheckbox";
import { DateTimeCell, LocationCell, NameCell, StatusCell } from "./rows";

// 1. Define the interface here instead of importing from fakeData
export interface Appointment {
  user_id: string;
  name: string;
  avatar?: string;
  location: string;
  datetime: string;
  status: "pending" | "cancelled" | "attend";
}

// 2. Use ColumnDef<Appointment, any> to fix the generic mismatch
export const columns: ColumnDef<Appointment, any>[] = [
  {
    id: "select",
    header: SelectHeader,
    cell: SelectCell,
  },
  {
    id: "name",
    accessorKey: "name",
    header: "name",
    cell: NameCell,
  },
  {
    id: "location",
    accessorKey: "location",
    header: "location",
    cell: LocationCell,
  },
  {
    id: "datetime",
    accessorKey: "datetime",
    header: "datetime",
    cell: DateTimeCell,
  },
  {
    id: "status",
    accessorKey: "status",
    header: "status",
    cell: ({ row }) => {
      const status = row.original.status as string;

      let colorClass = "text-yellow-500";
      if (status === "attend") colorClass = "text-green-500";
      if (status === "cancelled") colorClass = "text-red-500";

      return createElement(
        "span",
        { className: `${colorClass} capitalize` },
        status,
      );
    },
  },
];
