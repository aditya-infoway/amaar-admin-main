import { ColumnDef, Row, Table } from "@tanstack/react-table";
import { createElement, useEffect, useState } from "react";

import {
  SelectCell,
  SelectHeader,
} from "@/components/shared/table/SelectCheckbox";
import { createRowActions } from "../shared/createRowActions";
import { TextCell } from "../shared/tableCells";
import { ItemGroup } from "./data";
import { ExportColumn } from "../shared/export";
import { StyledSwitch } from "@/components/shared/form/StyledSwitch";
import { Put, toastsuccessmsg, toasterrormsg } from "@/ApiHelper";

// 👇 Delete hide
const RowActions = createRowActions<ItemGroup>("itemgroup", {
  hideDelete: true,
});

function ItemGroupStatusCell({
  row,
  table,
}: {
  row: Row<ItemGroup>;
  table: Table<ItemGroup>;
}) {
  const [isActive, setIsActive] = useState(row.original.status === "active");

  useEffect(() => {
    setIsActive(row.original.status === "active");
  }, [row.original.status]);

  const handleToggle = async (checked: boolean) => {
    setIsActive(checked);
    try {
      const response = await Put(
        "master/itemgroup/toggle-status",
        {
          itemGroupId: Number(row.original.id),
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

export const columns: ColumnDef<ItemGroup>[] = [
  {
    id: "select",
    header: SelectHeader,
    cell: SelectCell,
    enableSorting: false,
  },
  {
    id: "categoryName",
    accessorKey: "categoryName",
    header: "Item Category",
    cell: TextCell,
  },
  {
    id: "groupName",
    accessorKey: "groupName",
    header: "Item Group Name",
    cell: TextCell,
  },
  {
    accessorKey: "type",
    header: "Group Type",
    cell: ({ getValue }) => {
      const isDefault = getValue<string>() === "default";
      return createElement(
        "span",
        { className: isDefault ? "text-primary-600 font-medium" : "" },
        isDefault ? "Default" : "Manual",
      );
    },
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
    cell: ({ row, table }) => <ItemGroupStatusCell row={row} table={table} />,
  },
  {
    id: "actions",
    header: "Actions",
    cell: RowActions,
    enableSorting: false,
  },
];

export const exportColumns: ExportColumn<ItemGroup>[] = [
  { key: "categoryName", header: "Item Category" },
  { key: "groupName", header: "Item Group Name" },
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