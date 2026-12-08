// columns.tsx
import { ColumnDef } from "@tanstack/react-table";
import {
  SelectCell,
  SelectHeader,
} from "@/components/shared/table/SelectCheckbox";
import { createRowActions } from "./shared/createRowActions";
import { TextCell } from "./shared/tableCells";
import { ExportColumn } from "./shared/export";
import { JobCard } from "./shared/types";

const RowActions = createRowActions<JobCard>("job-card");

export const createColumns = (): ColumnDef<JobCard>[] => [
  {
    id: "select",
    header: SelectHeader,
    cell: SelectCell,
    enableSorting: false,
  },
  {
    id: "srNo",
    header: "Sr No.",
    cell: ({ row }) => row.index + 1,
    enableSorting: false,
  },
  {
    id: "jobCardNo",
    accessorKey: "jobCardNo",
    header: "Job Card No.",
    cell: TextCell,
  },
  {
    id: "jobCardDate",
    accessorKey: "jobCardDate",
    header: "Date",
    cell: TextCell,
  },
  {
    id: "customerName",
    accessorKey: "customerName",
    header: "Customer Name",
    cell: TextCell,
  },
  {
    id: "vehicleModel",
    accessorKey: "vehicleModel",
    header: "Vehicle Model",
    cell: TextCell,
  },
  {
    id: "registrationNumber",
    accessorKey: "registrationNumber",
    header: "Reg. No.",
    cell: TextCell,
  },
  {
    id: "serviceAdvisor",
    accessorKey: "serviceAdvisor",
    header: "Service Advisor",
    cell: TextCell,
  },
  {
    id: "priority",
    accessorKey: "priority",
    header: "Priority",
    cell: ({ getValue }) => {
      const val = getValue<string>();
      return (
        <span
          className={`rounded px-2 py-1 text-xs font-medium ${
            val === "Urgent"
              ? "bg-red-100 text-red-700"
              : "bg-green-100 text-green-700"
          }`}
        >
          {val}
        </span>
      );
    },
  },
  {
    id: "status",
    accessorKey: "status",
    header: "Status",
    cell: ({ getValue }) => (getValue() === "active" ? "Active" : "Inactive"),
  },
  {
    id: "actions",
    header: "Actions",
    cell: RowActions,
    enableSorting: false,
  },
];

export const exportColumns: ExportColumn<JobCard>[] = [
  { key: "jobCardNo", header: "Job Card No." },
  { key: "jobCardDate", header: "Date" },
  { key: "customerName", header: "Customer Name" },
  { key: "mobileNumber", header: "Mobile Number" },
  { key: "vehicleModel", header: "Vehicle Model" },
  { key: "registrationNumber", header: "Reg. No." },
  { key: "serviceAdvisor", header: "Service Advisor" },
  { key: "priority", header: "Priority" },
  { key: "status", header: "Status" },
];
