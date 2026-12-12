// src/pages/contact-enquiry/columns.tsx
import { ColumnDef } from "@tanstack/react-table";
import { createElement } from "react";
import { TextCell } from "../shared/tableCells";
import { formatDateDDMMYYYY } from "@/ApiHelper";

export interface ContactEnquiryRow {
  enquiryId: number;
  name: string;
  company: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: string;
  created: string;
}

export const columns: ColumnDef<ContactEnquiryRow>[] = [
  { id: "name", accessorKey: "name", header: "Name", cell: TextCell },
  { id: "company", accessorKey: "company", header: "Company", cell: TextCell },
  { id: "email", accessorKey: "email", header: "Email", cell: TextCell },
  { id: "phone", accessorKey: "phone", header: "Phone", cell: TextCell },
  { id: "subject", accessorKey: "subject", header: "Subject", cell: TextCell },
  {
    id: "message",
    accessorKey: "message",
    header: "Message",
    cell: (info) =>
      createElement(
        "span",
        {
          className: "truncate max-w-[200px] block",
          title: info.getValue<string>(),
        },
        info.getValue<string>(),
      ),
  },
  {
    id: "status",
    accessorKey: "status",
    header: "Status",
    cell: (info) => {
      const status = info.getValue<string>();
      const color = status === "New" ? "text-blue-500" : "text-green-500";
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
    header: "Date",
    cell: (info) => formatDateDDMMYYYY(info.getValue<string>()),
  },
];

export const exportColumns = [
  { key: "name" as const, header: "Name" },
  { key: "company" as const, header: "Company" },
  { key: "email" as const, header: "Email" },
  { key: "phone" as const, header: "Phone" },
  { key: "subject" as const, header: "Subject" },
  { key: "message" as const, header: "Message" },
  { key: "status" as const, header: "Status" },
  { key: "created" as const, header: "Date" },
];
