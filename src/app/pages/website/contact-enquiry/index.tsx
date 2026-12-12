// src/pages/contact-enquiry/ContactEnquiryPage.tsx
import { useEffect, useState } from "react";
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { Page } from "@/components/shared/Page";
import { MasterTable } from "../shared/MasterTable";
import { MasterToolbar } from "../shared/MasterToolbar";
import { Get, toasterrormsg } from "@/ApiHelper";

// 1. Import the export functions
import { exportToExcel, exportToPdf } from "../shared/export";

// 2. Import the exportColumns
import { columns, ContactEnquiryRow, exportColumns } from "./columns";

export default function ContactEnquiryPage() {
  const [data, setData] = useState<ContactEnquiryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const response = await Get("master/contact-enquiry/list", {}, false);
        if (response?.data?.success) {
          setData(response.data.data);
        }
      } catch (error) {
        toasterrormsg("Failed to load contact enquiries");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const table = useReactTable({
    data,
    columns,
    state: { globalFilter, sorting },
    getRowId: (row) => String(row.enquiryId),
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  // 3. Create the export rows based on the current table view (filtered/sorted)
  const exportRows = table
    .getFilteredRowModel()
    .rows.map((row) => row.original);

  return (
    <Page title="Contact Enquiries">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Contact Enquiries"
          searchPlaceholder="Search by name, email, subject..."
          table={table}
          showFilters={false}
          // 4. Wire up the export functions
          onExportExcel={() =>
            exportToExcel(exportRows, exportColumns, "contact-enquiries")
          }
          onExportPdf={() =>
            exportToPdf(
              exportRows,
              exportColumns,
              "Contact Enquiry List",
              "contact-enquiries",
            )
          }
          onToggleFilters={() => {}}
        />
        <MasterTable
          table={table}
          columnCount={columns.length}
          emptyMessage={
            loading ? "Loading enquiries..." : "No enquiries found."
          }
        />
      </div>
    </Page>
  );
}
