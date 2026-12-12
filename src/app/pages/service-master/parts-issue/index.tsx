import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  RowSelectionState,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";

import { Page } from "@/components/shared/Page";
import { Input, Button } from "@/components/ui";
import { fuzzyFilter } from "@/utils/react-table/fuzzyFilter";
import { Get, Delete, toastsuccessmsg, toasterrormsg } from "@/ApiHelper";
import { exportToExcel, exportToPdf } from "../shared/export";
import { MasterTable } from "../shared/MasterTable";
import { MasterToolbar } from "../shared/MasterToolbar";
import { columns, exportColumns } from "./columns";
import { PartsIssue, mapApiPartsIssueToPartsIssue } from "./data";
import { PartsIssueDrawer } from "./PartsIssueDrawer";
import { LabourIssueDrawer } from "./LabourIssueDrawer";


export default function PartsIssuePage() {
  const navigate = useNavigate();
  const [data, setData] = useState<PartsIssue[]>([]);
  const [loading, setLoading] = useState(true);
  const [labourDrawerOpen, setLabourDrawerOpen] = useState(false);
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [showFilters, setShowFilters] = useState(false);
  // const [filterIssueNo, setFilterIssueNo] = useState("");
  const [filterJobCardNo, setFilterJobCardNo] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [viewing, setViewing] = useState<PartsIssue | null>(null);
  const fetchAll = async () => {
    setLoading(true);
    try {
      const [pi, lb, jc] = await Promise.all([
        Get("partsissue/list", {}, false),
        Get("partsissue/labour/list", {}, false).catch(() => null),
        Get("job-card/list", {}, false).catch(() => null),
      ]);

      if (!pi.data?.success) {
        toasterrormsg(pi.data?.message || "Failed to fetch parts issues.");
        return;
      }

      // jobCardId <-> jobCardNo
      const jobNoById = new Map<string, string>();
      const idByJobNo = new Map<string, string>();
      (jc?.data?.data || []).forEach((j: any) => {
        const id = String(j.jobCardId ?? j.id);
        const no = String(j.jobCardNo ?? j.jobCardNumber ?? j.jobNo ?? id);
        jobNoById.set(id, no);
        idByJobNo.set(no, id);
      });

      // job card wise ek hi row
      const byJob = new Map<string, PartsIssue>();

      (pi.data.data || [])
        .map(mapApiPartsIssueToPartsIssue)
        .forEach((p: PartsIssue) => {
          const key = p.jobCardNo;
          const cur = byJob.get(key);
          if (cur) {
            cur.totalItems = cur.totalItems + p.totalItems;
            cur.totalQty = cur.totalQty + p.totalQty;
            cur.partsIssueIds!.push(p.id);
            if (!cur.jobCardId)
              cur.jobCardId = p.jobCardId || idByJobNo.get(key) || "";
          } else {
            byJob.set(key, {
              ...p,
              id: `jc-${key}`,
              partsIssueIds: [p.id],
              jobCardId: p.jobCardId || idByJobNo.get(key) || "",
            });
          }
        });

      (lb?.data?.data || []).forEach((l: any) => {
        const key = jobNoById.get(String(l.jobCardId)) || `JC-${l.jobCardId}`;
        const cur = byJob.get(key);
        if (cur) {
          // parts issue wali row me labour ki jobCardId pakki kar do
          if (!cur.jobCardId) cur.jobCardId = String(l.jobCardId);
          return;
        }
        byJob.set(key, {
          id: `jc-${key}`,
          issueNo: "",
          issueDate: "",
          jobCardNo: key,
          jobCardId: String(l.jobCardId),
          totalItems: 0,
          totalQty: 0,
          createdBy: l.createdBy || "",
          createdType: l.createdType || "",
          createdAt: l.created,
          partsIssueIds: [],
        });
      });

      setData([...byJob.values()]);
    } catch {
      toasterrormsg("Something went wrong while fetching parts issues.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchAll();
  }, []);

  const filteredData = useMemo(() => {
    const q = filterJobCardNo.toLowerCase();
    return data.filter(
      (item) => !q || (item.jobCardNo || "").toLowerCase().includes(q),
    );
  }, [data, filterJobCardNo]);
  const deleteIssueIds = async (ids: string[]) => {
    await Promise.all(
      ids.map((id) =>
        Delete("partsissue/delete", { partsIssueId: Number(id) }, false),
      ),
    );
  };

  const handleDeleteOne = async (row: PartsIssue) => {
    const ids = row.partsIssueIds || [];
    if (!ids.length) {
      toasterrormsg("This job card has no parts issue to delete.");
      return;
    }
    try {
      await deleteIssueIds(ids);
      toastsuccessmsg("Parts issue deleted successfully.");
      fetchAll();
    } catch (error) {
      toasterrormsg("Something went wrong while deleting the parts issue.");
    }
  };

  const handleDeleteMany = async (rows: { original: PartsIssue }[]) => {
    try {
      await deleteIssueIds(rows.flatMap((r) => r.original.partsIssueIds || []));
      setRowSelection({});
      toastsuccessmsg("Selected parts issues deleted successfully.");
      fetchAll();
    } catch (error) {
      toasterrormsg("Something went wrong while deleting parts issues.");
    }
  };

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting, rowSelection },
    enableRowSelection: true,
    getRowId: (row) => row.id,
    meta: {
      viewRow: (row: PartsIssue) => {
        setViewing(row);
        setDrawerOpen(true);
      },
      deleteRow: (row) => handleDeleteOne(row.original),
      deleteRows: (rows) => handleDeleteMany(rows),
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

  return (
    <Page title="Parts Issue">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Parts Issue"
          createLabel="Create Parts Issue"
          searchPlaceholder="Search parts issues..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          extraActions={
            <Button
              variant="outlined"
              color="primary"
              onClick={() => setLabourDrawerOpen(true)}
            >
              Add Labour
            </Button>
          }
          onCreate={() => navigate("/service-master/parts-issue/create")}
          onExportExcel={() =>
            exportToExcel(filteredData, exportColumns, "parts-issues")
          }
          onExportPdf={() =>
            exportToPdf(
              filteredData,
              exportColumns,
              "Parts Issue List",
              "parts-issues",
            )
          }
          filterPanel={
            <div className="grid gap-4 sm:grid-cols-3">
              {/* <Input
                label="Issue No."
                value={filterIssueNo}
                onChange={(e) => setFilterIssueNo(e.target.value)}
                placeholder="Filter by issue no."
              /> */}
              <Input
                label="Job Card No."
                value={filterJobCardNo}
                onChange={(e) => setFilterJobCardNo(e.target.value)}
                placeholder="Filter by job card no."
              />
            </div>
          }
        />

        <MasterTable
          table={table}
          columnCount={columns.length}
          emptyMessage={
            loading
              ? "Loading parts issues..."
              : "No parts issues found. Click Create Parts Issue to add one."
          }
        />
        <PartsIssueDrawer
          isOpen={drawerOpen}
          close={() => setDrawerOpen(false)}
          partsIssueIds={viewing?.partsIssueIds || []}
          jobCardId={viewing?.jobCardId || ""}
          jobCardNo={viewing?.jobCardNo || ""}
        />
        <LabourIssueDrawer
          isOpen={labourDrawerOpen}
          close={() => setLabourDrawerOpen(false)}
          onSaved={fetchAll}
        />
      </div>
    </Page>
  );
}
