import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { EnvelopeIcon } from "@heroicons/react/24/outline";
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  RowSelectionState,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { Badge, Input } from "@/components/ui";
import { Listbox } from "@/components/shared/form/StyledListbox";
import { Page } from "@/components/shared/Page";
import { SelectCell, SelectHeader } from "@/components/shared/table/SelectCheckbox";
import { fuzzyFilter } from "@/utils/react-table/fuzzyFilter";
import { Get, GetBlob, toasterrormsg } from "@/ApiHelper";
import { MasterTable } from "../shared/MasterTable";
import { MasterToolbar } from "../shared/MasterToolbar";
import { exportToExcel, exportToPdf } from "../shared/export";
import { TextCell } from "../shared/tableCells";
import { createRowActions } from "../shared/createRowActions";
import { formatPoDate, PoDetails, PurchaseOrderViewDrawer } from "./PurchaseOrderViewDrawer";

type PurchaseOrderRow = {
  id: string;
  poNumber: string;
  poDate: string;
  serialNo: number | null;
  supplierName: string;
  deliveryLocation: string;
  totalAmount: string;
  status: string;
  mailStatus: string | null;
  createdBy?: string;
  createdType?: string;
};

const exportColumns = [
  { key: "poNumber" as const, header: "PO Number" },
  { key: "serialNo" as const, header: "Serial No" },
  { key: "poDate" as const, header: "PO Date" },
  { key: "supplierName" as const, header: "Supplier Name" },
  { key: "deliveryLocation" as const, header: "Delivery Location" },
  { key: "totalAmount" as const, header: "Total Amount" },
  { key: "createdBy" as const, header: "Created By" },
  { key: "createdType" as const, header: "Created Type" },
  { key: "status" as const, header: "Status" },
];

const fetchPo = async (id: string): Promise<PoDetails | null> => {
  try {
    const res = await Get(`purchase-order/${id}`, {}, false);
    if (res.data?.success) return res.data.data;
    toasterrormsg(res.data?.message || "Failed to load purchase order.");
  } catch (err: any) {
    toasterrormsg(err?.response?.data?.message || "Failed to load purchase order.");
  }
  return null;
};

const printPo = async (id: string) => {
  try {
    const res = await GetBlob(`purchase-order/print/${id}`);
    const blob: Blob = res.data;

    // backend error JSON bheje to PDF ki jagah wahi message dikhao
    if (!blob.type.includes("application/pdf")) {
      let msg = "Failed to generate purchase order.";
      try {
        msg = JSON.parse(await blob.text()).message || msg;
      } catch {}
      toasterrormsg(msg);
      return;
    }

    const blobUrl = window.URL.createObjectURL(blob);
    window.open(blobUrl, "_blank");
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60_000);
  } catch (err: any) {
    toasterrormsg(err?.message || "Failed to print purchase order.");
  }
};

const RowActions = createRowActions<PurchaseOrderRow>("Purchase Order", {
//   withView: true,
//   withPrint: true,
  edit: false,
  delete: false,
});

export default function PurchaseOrderList() {
  const navigate = useNavigate();
  const [data, setData] = useState<PurchaseOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [showFilters, setShowFilters] = useState(false);
  const [filterSupplier, setFilterSupplier] = useState("");
  const [filterLocation, setFilterLocation] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [viewPo, setViewPo] = useState<PoDetails | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const financialYearId = localStorage.getItem("financialYearId");
        const res = await Get("purchase-order/list", { financialYearId }, false);
        if (res.data?.success) setData(res.data.data || []);
        else toasterrormsg(res.data?.message || "Failed to load purchase order list.");
      } catch (err: any) {
        toasterrormsg(err?.response?.data?.message || "Failed to load purchase order list.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const columns = useMemo(
    () => [
      { id: "select", header: SelectHeader, cell: SelectCell, enableSorting: false },
      { accessorKey: "poNumber", header: "PO Number", cell: TextCell },
      {
        accessorKey: "serialNo",
        header: "Serial No",
        cell: ({ getValue }: any) => getValue() ?? "—",
      },
      {
        accessorKey: "poDate",
        header: "PO Date",
        cell: ({ getValue }: any) => formatPoDate(getValue()),
      },
      { accessorKey: "supplierName", header: "Supplier Name", cell: TextCell },
      { accessorKey: "deliveryLocation", header: "Delivery Location", cell: TextCell },
      { accessorKey: "totalAmount", header: "Total Amount", cell: TextCell },
      { accessorKey: "createdBy", header: "Created By", cell: TextCell },
      { accessorKey: "createdType", header: "Created Type", cell: TextCell },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ getValue, row }: any) => {
          const mail = row.original.mailStatus;
          return (
            <div className="flex items-center gap-2">
              <Badge variant="outlined" color="success" className="rounded-full">
                {getValue()}
              </Badge>
              {(mail === "sent" || mail === "failed") && (
                <span title={mail === "sent" ? "Mail sent to supplier" : "Mail failed to send"}>
                  <EnvelopeIcon
                    className={`size-5 ${mail === "sent" ? "text-success" : "text-error"}`}
                  />
                </span>
              )}
            </div>
          );
        },
      },
      { id: "actions", header: "Actions", cell: RowActions, enableSorting: false },
    ],
    [],
  );

  const toOptions = (values: string[]) => [
    { id: "", label: "All" },
    ...[...new Set(values)].filter(Boolean).map((v) => ({ id: v, label: v })),
  ];
  const locationOptions = toOptions(data.map((o) => o.deliveryLocation));
  const statusOptions = toOptions(data.map((o) => o.status));

  const filtered = useMemo(
    () =>
      data.filter(
        (o) =>
          (!filterSupplier ||
            o.supplierName.toLowerCase().includes(filterSupplier.toLowerCase())) &&
          (!filterLocation || o.deliveryLocation === filterLocation) &&
          (!filterStatus || o.status === filterStatus),
      ),
    [data, filterSupplier, filterLocation, filterStatus],
  );

  const table = useReactTable({
    data: filtered,
    columns,
    state: { globalFilter, sorting, rowSelection },
    enableRowSelection: true,
    getRowId: (row) => row.id,
    meta: {
      viewRow: async (row: PurchaseOrderRow) => setViewPo(await fetchPo(row.id)),
      printRow: (row: PurchaseOrderRow) => printPo(row.id),
    },
    filterFns: { fuzzy: fuzzyFilter },
    globalFilterFn: fuzzyFilter,
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const exportRows = () => filtered.map((o) => ({ ...o, poDate: formatPoDate(o.poDate) }));

  return (
    <Page title="Purchase Order">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Purchase Order"
          createLabel="Create Purchase Order"
          searchPlaceholder="Search purchase orders..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          onCreate={() => navigate("/purchase-master/purchase-order/create")}
          onExportExcel={() => exportToExcel(exportRows(), exportColumns, "purchase-orders")}
          onExportPdf={() =>
            exportToPdf(exportRows(), exportColumns, "Purchase Order List", "purchase-orders")
          }
          filterPanel={
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Supplier Name"
                value={filterSupplier}
                onChange={(e) => setFilterSupplier(e.target.value)}
                placeholder="Filter by supplier name"
              />
              <Listbox
                data={locationOptions}
                value={locationOptions.find((o) => o.id === filterLocation) || locationOptions[0]}
                onChange={(o) => setFilterLocation(o.id)}
                label="Delivery Location"
                displayField="label"
              />
              <Listbox
                data={statusOptions}
                value={statusOptions.find((o) => o.id === filterStatus) || statusOptions[0]}
                onChange={(o) => setFilterStatus(o.id)}
                label="Status"
                displayField="label"
              />
            </div>
          }
        />
        <MasterTable
          table={table}
          columnCount={columns.length}
          emptyMessage={
            loading
              ? "Loading purchase orders..."
              : "No purchase orders found. Click Create Purchase Order to add one."
          }
        />
      </div>

      <PurchaseOrderViewDrawer
        po={viewPo}
        onClose={() => setViewPo(null)}
        onPrint={() => viewPo && printPo(String(viewPo.purchaseOrderId))}
      />
    </Page>
  );
}