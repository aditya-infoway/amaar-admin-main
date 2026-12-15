import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  RowSelectionState,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { createPortal } from "react-dom";
import * as XLSX from "xlsx";
import { Country, State } from "country-state-city";
import { Download, Upload, X } from "lucide-react";
import { Page } from "@/components/shared/Page";
import { Input } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { Listbox } from "@/components/shared/form/StyledListbox";
import { fuzzyFilter } from "@/utils/react-table/fuzzyFilter";
import { Get, Post, Delete, toastsuccessmsg, toasterrormsg } from "@/ApiHelper";
import { exportToExcel, exportToPdf } from "../shared/export";
import { MasterTable } from "../shared/MasterTable";
import { MasterToolbar } from "../shared/MasterToolbar";
import { statusOptions } from "../shared/constants";
import { downloadAccountImportErrorExcel } from "../shared/exportAccountImportErrors";
import {
  IMPORT_COLUMNS,
  normHeader,
  downloadAccountTemplate,
  // downloadAccountSampleFile,
} from "../shared/accountImportTemplate";
import { createColumns, exportColumns } from "./columns";
import { Account, mapApiAccountToAccount } from "../shared/types";

const pad = (n: number) => String(n).padStart(2, "0");

// Excel ki cell value -> clean string (Date ho to YYYY-MM-DD)
const cleanCell = (v: any): string => {
  if (v instanceof Date && !isNaN(v.getTime())) {
    return `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}`;
  }
  return String(v ?? "").trim();
};

export default function AccountPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [groupOptions, setGroupOptions] = useState<
    { id: string; label: string }[]
  >([]);
  const [accountGroups, setAccountGroups] = useState<
    { groupName: string; subGroupName: string }[]
  >([]);
  const [allGroups, setAllGroups] = useState<{ groupName: string }[]>([]);

  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [showFilters, setShowFilters] = useState(false);
  const [filterAccountName, setFilterAccountName] = useState("");
  const [filterGroup, setFilterGroup] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // ---- Import state ----
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);

  // Excel dropdown ke liye group names (main groups nahi, sirf select hone wale)
  // Excel dropdown ke liye saare group names
  const importGroupNames = useMemo(
    () =>
      Array.from(
        new Set(
          allGroups
            .map((g: any) => String(g.groupName ?? g.name ?? "").trim())
            .filter(Boolean),
        ),
      ).sort((a, b) => a.localeCompare(b)),
    [allGroups],
  );

  const closeImportModal = () => {
    setImportOpen(false);
    setImportFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleImportReject = (resData: any) => {
    const list = Array.isArray(resData?.error)
      ? resData.error
      : Array.isArray(resData?.data)
        ? resData.data
        : [];

    if (list.length > 0) {
      downloadAccountImportErrorExcel(list);
      toasterrormsg(
        `Import rejected. ${list.length} error(s) found. Error file downloaded.`,
      );
    } else {
      toasterrormsg(
        resData?.message ||
          "Failed to import Excel file. Please check the format.",
      );
    }
  };

  const readAccountExcel = async (file: File): Promise<any[]> => {
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: "array", cellDates: true });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const json = XLSX.utils.sheet_to_json<any>(ws, {
      defval: "",
      raw: true,
      blankrows: true,
    });

    const countries = Country.getAllCountries();
    const rows: any[] = [];

    json.forEach((row, i) => {
      const out: any = { excelRow: i + 2 }; // header = row 1
      Object.keys(row).forEach((h) => {
        const key = IMPORT_COLUMNS[normHeader(h)];
        if (key) out[key] = cleanCell(row[h]);
      });

      // poori blank row ignore
      const hasData = Object.values(IMPORT_COLUMNS).some((k) => out[k]);
      if (!hasData) return;

      // State Code = State ke naam se (form jaisa)
      const country = countries.find(
        (c) => c.name.toLowerCase() === (out.countryName || "").toLowerCase(),
      );
      const state = country
        ? State.getStatesOfCountry(country.isoCode).find(
            (s) => s.name.toLowerCase() === (out.stateName || "").toLowerCase(),
          )
        : undefined;
      out.stateCode = state?.isoCode || "";

      rows.push(out);
    });
    return rows;
  };

  const handleImportExcel = async () => {
    if (!importFile) return toasterrormsg("Please select a file first.");
    setImporting(true);
    try {
      const rows = await readAccountExcel(importFile);
      if (rows.length === 0) {
        return toasterrormsg("No valid rows found in the file.");
      }

      const financialYearId = localStorage.getItem("financialYearId");

      const response = await Post(
        "master/account/bulk-import",
        { rows, financialYearId },
        false,
      );

      if (response?.data?.success) {
        toastsuccessmsg(
          response.data?.message || "Accounts imported successfully.",
        );
        closeImportModal();
        fetchAll();
      } else {
        handleImportReject(response?.data);
      }
    } catch (error: any) {
      handleImportReject(error?.response?.data);
    } finally {
      setImporting(false);
    }
  };

  const fetchAll = async () => {
    setLoading(true);
    try {
      const response = await Get("master/account/list", {}, false);
      if (response.data?.success) {
        const mapped: Account[] = (response.data.data || []).map(
          mapApiAccountToAccount,
        );
        setData(mapped);

        const uniqueGroups = Array.from(
          new Map(
            mapped
              .filter((item) => item.groupName)
              .map((item) => [
                item.groupName as string,
                {
                  id: item.groupName as string,
                  label: item.groupName as string,
                },
              ]),
          ).values(),
        );
        setGroupOptions(uniqueGroups);
      } else {
        toasterrormsg(response.data?.message || "Failed to fetch accounts.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while fetching account data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Main group (typed) ka naam dikhane ke liye account groups
  useEffect(() => {
    (async () => {
      try {
        const res = await Get("master/account-group/list", {}, false);
        if (res.data?.success) setAccountGroups(res.data.data || []);
      } catch {
        // main group na mile to sirf group name dikhega
      }
    })();
  }, []);

  // Import dropdown ke liye poori group list
  useEffect(() => {
    (async () => {
      try {
        const res = await Get("master/group/list", {}, false);
        setAllGroups(res?.data?.data || res?.data || []);
      } catch {
        // dropdown khali rahega
      }
    })();
  }, []);

  const getGroupLabel = (groupName?: string) => {
    if (!groupName) return "";
    const row = accountGroups.find(
      (r) =>
        r.subGroupName?.trim().toLowerCase() === groupName.trim().toLowerCase(),
    );
    return row ? `${row.groupName} → ${groupName}` : groupName;
  };

  const columns = useMemo(
    () => createColumns(getGroupLabel),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [accountGroups],
  );

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      if (
        filterAccountName &&
        !item.accountName
          ?.toLowerCase()
          .includes(filterAccountName.toLowerCase())
      )
        return false;
      if (filterGroup && item.groupName !== filterGroup) return false;
      if (filterStatus && item.status !== filterStatus) return false;
      return true;
    });
  }, [data, filterAccountName, filterGroup, filterStatus]);

  const exportRows = filteredData.map((row) => ({
    ...row,
    groupName: getGroupLabel(row.groupName),
  }));

  // ---- Delete (single) ----
  const handleDeleteOne = async (row: Account) => {
    try {
      const response = await Delete(
        "master/account/delete",
        { accountId: Number(row.id) },
        false,
      );
      if (response.data?.success) {
        toastsuccessmsg(
          response.data?.message || "Account deleted successfully.",
        );
        setData((prev) => prev.filter((item) => item.id !== row.id));
      } else {
        toasterrormsg(response.data?.message || "Failed to delete account.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while deleting the account.");
    }
  };

  // ---- Delete (bulk) ----
  const handleDeleteMany = async (rows: { original: Account }[]) => {
    try {
      await Promise.all(
        rows.map((r) =>
          Delete(
            "master/account/delete",
            { accountId: Number(r.original.id) },
            false,
          ),
        ),
      );
      const ids = new Set(rows.map((r) => r.original.id));
      setData((prev) => prev.filter((item) => !ids.has(item.id)));
      setRowSelection({});
      toastsuccessmsg("Selected accounts deleted successfully.");
    } catch (error) {
      toasterrormsg("Something went wrong while deleting accounts.");
    }
  };

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting, rowSelection },
    enableRowSelection: (row) => !row.original.isDefault,
    getRowId: (row) => row.id,
    meta: {
      openEditDrawer: (row: Account) => {
        navigate(`/user-master/accounts/edit/${row.id}`);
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
    <Page title="Account">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="Account"
          createLabel="Create Account"
          searchPlaceholder="Search accounts..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          onCreate={() => navigate("/user-master/accounts/create")}
          importButton={
            <Button
              variant="outlined"
              className="h-9 gap-2 rounded-md px-3 text-sm"
              onClick={() => setImportOpen(true)}
            >
              <Upload className="size-4" />
              <span>Import Excel</span>
            </Button>
          }
          onExportExcel={() =>
            exportToExcel(exportRows, exportColumns, "accounts")
          }
          onExportPdf={() =>
            exportToPdf(exportRows, exportColumns, "Account List", "accounts")
          }
          filterPanel={
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Account Name"
                value={filterAccountName}
                onChange={(e) => setFilterAccountName(e.target.value)}
                placeholder="Filter by account name"
              />
              <Listbox
                data={[{ id: "", label: "All" }, ...groupOptions]}
                value={
                  [{ id: "", label: "All" }, ...groupOptions].find(
                    (item) => item.id === filterGroup,
                  ) || { id: "", label: "All" }
                }
                onChange={(item) => setFilterGroup(item.id)}
                label="Group"
                placeholder="All groups"
                displayField="label"
              />
              <Listbox
                data={[{ id: "", label: "All" }, ...statusOptions]}
                value={
                  [{ id: "", label: "All" }, ...statusOptions].find(
                    (item) => item.id === filterStatus,
                  ) || { id: "", label: "All" }
                }
                onChange={(item) => setFilterStatus(item.id)}
                label="Status"
                placeholder="All statuses"
                displayField="label"
              />
            </div>
          }
        />

        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => setImportFile(e.target.files?.[0] ?? null)}
        />

        <MasterTable
          table={table}
          columnCount={columns.length}
          emptyMessage={
            loading
              ? "Loading accounts..."
              : "No accounts found. Click Create Account to add one."
          }
        />
      </div>

      {/* Import Modal */}
      {importOpen &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto bg-black/50 px-4 pt-10">
            <div className="dark:bg-dark-700 w-full max-w-xl rounded-lg bg-white shadow-xl">
              <div className="dark:border-dark-500 flex items-center justify-between border-b border-gray-200 px-6 py-4">
                <h3 className="text-lg font-semibold">Import Accounts</h3>
                <button type="button" onClick={closeImportModal}>
                  <X className="size-5" />
                </button>
              </div>

              <div className="space-y-5 p-6">
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                  <button
                    type="button"
                    onClick={() => downloadAccountTemplate(importGroupNames)}
                    className="text-primary-600 flex cursor-pointer items-center gap-2 text-sm"
                  >
                    <Download className="size-4" /> Download template
                  </button>
                  {/* <button
                    type="button"
                    onClick={() => downloadAccountSampleFile(importGroupNames)}
                    className="text-primary-600 flex cursor-pointer items-center gap-2 text-sm"
                  >
                    <Download className="size-4" /> Download sample data file
                  </button> */}
                </div>

                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="dark:border-dark-400 flex min-h-40 cursor-pointer flex-col items-center justify-center gap-3 rounded-md border-2 border-dashed border-gray-300 p-10 text-sm"
                >
                  <Upload className="size-6" />
                  <span>
                    {importFile
                      ? importFile.name
                      : "Select an Excel / CSV file"}
                  </span>
                </div>
              </div>

              <div className="dark:border-dark-500 flex justify-end gap-2 border-t border-gray-200 px-6 py-4">
                <Button variant="outlined" onClick={closeImportModal}>
                  Close
                </Button>
                <Button
                  onClick={handleImportExcel}
                  disabled={!importFile || importing}
                >
                  {importing ? "Importing..." : "Import"}
                </Button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </Page>
  );
}
