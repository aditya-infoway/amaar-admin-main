// columns.tsx
import { ColumnDef } from "@tanstack/react-table";
import {
  SelectCell,
  SelectHeader,
} from "@/components/shared/table/SelectCheckbox";
import { createRowActions } from "./../shared/createRowActions";
import { TextCell } from "./../shared/tableCells";
import { ExportColumn } from "./../shared/export";
import { JobCard } from "./../shared/types";

const RowActions = createRowActions<JobCard>("job-card", {
  withView: true,
  delete: false, 
});

const fmtDate = (value?: string) => {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}`;
};

const statusClass = (val: string) =>
  val === "Completed" || val === "Closed"
    ? "bg-green-100 text-green-700"
    : val === "On Hold"
      ? "bg-red-100 text-red-700"
      : val === "In Progress"
        ? "bg-amber-100 text-amber-700"
        : "bg-blue-100 text-blue-700";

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
    accessorFn: (row) => fmtDate(row.jobCardDate),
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
    accessorFn: (row) => fmtDate(row.createdAt),
    header: "Created On",
    cell: TextCell,
  },
  {
    id: "status",
    accessorKey: "status",
    header: "Status",
    cell: ({ getValue }) => {
      const val = getValue<string>();
      return (
        <span
          className={`rounded px-2 py-1 text-xs font-medium ${statusClass(val)}`}
        >
          {val || "—"}
        </span>
      );
    },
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
  {
    key: "jobCardDate",
    header: "Date",
    format: (v: unknown) => fmtDate(v as string),
  },
  { key: "customerName", header: "Customer Name" },
  { key: "vehicleModel", header: "Vehicle Model" },
  { key: "registrationNumber", header: "Reg. No." },
  { key: "serviceAdvisor", header: "Service Advisor" },
  { key: "priority", header: "Priority" },
  { key: "createdBy", header: "Created By" },
  { key: "createdType", header: "Created Type" },
  {
    key: "createdAt",
    header: "Created On",
    format: (v: unknown) => fmtDate(v as string),
  },
  { key: "status", header: "Status" },
];