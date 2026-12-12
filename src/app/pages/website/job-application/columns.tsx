// src/pages/job-application/columns.tsx
import { ColumnDef } from "@tanstack/react-table";
import { createElement } from "react";
import { TextCell } from "../shared/tableCells";
import { formatDateDDMMYYYY } from "@/ApiHelper";

export interface JobApplicationRow {
  applicationId: number;
  fullName: string;
  email: string;
  phone: string;
  position: string;
  experience: string;
  location: string;
  status: string;
  created: string;
  resumePath: string;
}

export const columns: ColumnDef<JobApplicationRow>[] = [
  { id: "fullName", accessorKey: "fullName", header: "Name", cell: TextCell },
  { id: "email", accessorKey: "email", header: "Email", cell: TextCell },
  { id: "phone", accessorKey: "phone", header: "Phone", cell: TextCell },
  {
    id: "position",
    accessorKey: "position",
    header: "Position",
    cell: TextCell,
  },
  {
    id: "experience",
    accessorKey: "experience",
    header: "Experience",
    cell: TextCell,
  },
  {
    id: "location",
    accessorKey: "location",
    header: "Location",
    cell: TextCell,
  },
  {
    id: "resume",
    header: "Resume",
    cell: ({ row }) => {
      const path = row.original.resumePath;
      if (!path)
        return createElement("span", { className: "text-gray-400" }, "N/A");

      // Assuming your backend serves uploads from /uploads or similar
      // Adjust the base URL if your files are hosted elsewhere
      const fileUrl = `http://localhost:8001/${path}`;

      return createElement(
        "a",
        {
          href: fileUrl,
          target: "_blank",
          rel: "noopener noreferrer",
          className: "text-blue-500 hover:underline",
        },
        "View Resume",
      );
    },
  },
  {
    id: "status",
    accessorKey: "status",
    header: "Status",
    cell: (info) => {
      const status = info.getValue<string>() || "Pending";
      const color =
        status === "Reviewed" ? "text-green-500" : "text-yellow-500";
      return createElement(
        "span",
        { className: `${color} font-medium` },
        status,
      );
    },
  },
  {
    id: "created",
    accessorKey: "created",
    header: "Applied On",
    cell: (info) => formatDateDDMMYYYY(info.getValue<string>()),
  },
];

export const exportColumns = [
  { key: "fullName" as const, header: "Name" },
  { key: "email" as const, header: "Email" },
  { key: "phone" as const, header: "Phone" },
  { key: "position" as const, header: "Position" },
  { key: "experience" as const, header: "Experience" },
  { key: "location" as const, header: "Location" },
  { key: "status" as const, header: "Status" },
  { key: "created" as const, header: "Applied On" },
];
