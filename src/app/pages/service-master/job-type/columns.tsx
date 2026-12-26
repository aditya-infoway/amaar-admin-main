import { ColumnDef, Row, Table } from "@tanstack/react-table";
import { useEffect, useState } from "react";

import {
  SelectCell,
  SelectHeader,
} from "@/components/shared/table/SelectCheckbox";
import { createRowActions } from "../shared/createRowActions";
import { TextCell } from "../shared/tableCells";
import { JobType } from "./data";
import { ExportColumn } from "../shared/export";
import { StyledSwitch } from "@/components/shared/form/StyledSwitch";
import { Put, toastsuccessmsg, toasterrormsg } from "@/ApiHelper";

// 👇 Delete hide
const RowActions = createRowActions<JobType>("jobtype", {
  delete: false,
});

function JobTypeStatusCell({
  row,
  table,
}: {
  row: Row<JobType>;
  table: Table<JobType>;
}) {
  const [isActive, setIsActive] = useState(row.original.status === "active");

  useEffect(() => {
    setIsActive(row.original.status === "active");
  }, [row.original.status]);

  const handleToggle = async (checked: boolean) => {
    setIsActive(checked);
    try {
      const response = await Put(
        "master/jobtype/toggle-status",
        {
          jobTypeId: Number(row.original.id),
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

export const columns: ColumnDef<JobType>[] = [
  {
    id: "select",
    header: SelectHeader,
    cell: SelectCell,
    enableSorting: false,
  },
  {
    id: "jobTypeName",
    accessorKey: "jobTypeName",
    header: "Job Type Name",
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
    cell: ({ row, table }) => <JobTypeStatusCell row={row} table={table} />,
  },
  {
    id: "actions",
    header: "Actions",
    cell: RowActions,
    enableSorting: false,
  },
];

export const exportColumns: ExportColumn<JobType>[] = [
  { key: "jobTypeName", header: "Job Type Name" },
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