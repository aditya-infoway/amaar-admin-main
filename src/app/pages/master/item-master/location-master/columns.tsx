import { ColumnDef, Row, Table } from "@tanstack/react-table";
import { useEffect, useState } from "react";

import {
  SelectCell,
  SelectHeader,
} from "@/components/shared/table/SelectCheckbox";
import { createRowActions } from "../shared/createRowActions";
import { TextCell } from "../shared/tableCells";
import { Location } from "./data";
import { ExportColumn } from "../shared/export";
import { StyledSwitch } from "@/components/shared/form/StyledSwitch";
import { Put, toastsuccessmsg, toasterrormsg } from "@/ApiHelper";

// 👇 Item Master jaisa — createRowActions + hideDelete: true
const RowActions = createRowActions<Location>("location", {
  hideDelete: true,
});

function LocationStatusCell({
  row,
  table,
}: {
  row: Row<Location>;
  table: Table<Location>;
}) {
  const [isActive, setIsActive] = useState(row.original.status === "active");

  useEffect(() => {
    setIsActive(row.original.status === "active");
  }, [row.original.status]);

  const handleToggle = async (checked: boolean) => {
    setIsActive(checked);
    try {
      const response = await Put(
        "master/location/toggle-status",
        {
          locationId: Number(row.original.id),
          status: checked ? "active" : "inactive",
        },
        false,
      );
      if (response.data?.success) {
        toastsuccessmsg("Status updated successfully.");
        (table.options.meta as any)?.refreshData?.();
      } else {
        setIsActive(!checked);
        toasterrormsg(response.data?.message || "Failed to update status.");
      }
    } catch (err: any) {
      setIsActive(!checked);
      toasterrormsg(
        err?.response?.data?.message ||
          "Something went wrong while updating status.",
      );
    }
  };

  return (
    <StyledSwitch
      checked={isActive}
      onChange={handleToggle}
      srText={isActive ? "Active" : "Inactive"}
    />
  );
}

export const columns: ColumnDef<Location>[] = [
  {
    id: "select",
    header: SelectHeader,
    cell: SelectCell,
    enableSorting: false,
  },
  {
    id: "locationCode",
    accessorKey: "locationCode",
    header: "Location Code",
    cell: TextCell,
  },
  {
    id: "locationName",
    accessorKey: "locationName",
    header: "Location Name",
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
      return `${String(date.getDate()).padStart(2, "0")}-${String(
        date.getMonth() + 1,
      ).padStart(2, "0")}-${date.getFullYear()}`;
    },
  },
  {
    id: "status",
    accessorKey: "status",
    header: "Status",
    cell: ({ row, table }) => <LocationStatusCell row={row} table={table} />,
  },
  {
    id: "actions",
    header: "Actions",
    cell: RowActions,
    enableSorting: false,
  },
];

export const exportColumns: ExportColumn<Location>[] = [
  { key: "locationCode", header: "Location Code" },
  { key: "locationName", header: "Location Name" },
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
    format: (value: unknown) => (value === "active" ? "Active" : "Inactive"),
  },
];