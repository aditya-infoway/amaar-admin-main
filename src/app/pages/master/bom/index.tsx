import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  Row,
  RowSelectionState,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import * as XLSX from "xlsx";
import { Page } from "@/components/shared/Page";
import { Input } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { Listbox } from "@/components/shared/form/StyledListbox";
import { fuzzyFilter } from "@/utils/react-table/fuzzyFilter";
import { Get, Post, Delete, toastsuccessmsg, toasterrormsg } from "@/ApiHelper";
import { exportToExcel, exportToPdf, importFromExcel } from "../shared/export";
import { MasterTable } from "../shared/MasterTable";
import { MasterToolbar } from "../shared/MasterToolbar";
import { statusOptions } from "../shared/constants";
import { downloadBomImportTemplate } from "../shared/bomImportTemplate";
import { columns, exportColumns } from "./columns";
import { mapApiBOM2ToBOM2, BOM2 } from "./data";
import clsx from "clsx";
import { createPortal } from "react-dom";
import {
  Boxes,
  GitBranch,
  Upload,
  Download,
  X,
  Info,
  ChevronDown,
} from "lucide-react";
import { downloadImportErrorExcel } from "../shared/exportImportErrors";
export default function BOM2Page() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);

  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [showFilters, setShowFilters] = useState(false);
  const [filterItemName, setFilterItemName] = useState("");
  const [filterBOMName, setFilterBOMName] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [activeTab, setActiveTab] = useState<"bom" | "subBom">("bom");
  const [data, setData] = useState<BOM2[]>([]);
  const [subBomData, setSubBomData] = useState<BOM2[]>([]);

  const [showMoreRules, setShowMoreRules] = useState(false);

  // ---- Import Excel state ----
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const readBomExcel = async (
    file: File,
    mapping: Record<string, string>,
  ): Promise<any[]> => {
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: "array" });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const json = XLSX.utils.sheet_to_json<any>(ws, {
      defval: "",
      raw: true,
      blankrows: true,
    });

    const norm = (s: string) => String(s).trim().toLowerCase();
    const map: Record<string, string> = {};
    Object.entries(mapping).forEach(([k, v]) => (map[norm(k)] = v));
    return json.map((row, i) => {
      const out: any = { excelRow: i + 2 }; // 👈 header = row 1
      Object.keys(row).forEach((h) => {
        const key = map[norm(h)];
        if (key) out[key] = row[h];
      });
      return out;
    });
  };

  const closeImportModal = () => {
    setImportOpen(false);
    setImportFile(null);
    setShowMoreRules(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

   const handleImportReject = (resData: any) => {
    // backend errors "error" field me bhejta hai, kabhi "data" me
    const list = Array.isArray(resData?.error)
      ? resData.error
      : Array.isArray(resData?.data)
        ? resData.data
        : [];

    if (list.length > 0) {
      downloadImportErrorExcel(list); // auto download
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

  const handleImportExcel = async () => {
    if (!importFile) return toasterrormsg("Please select a file first.");
    const file = importFile;
    setImporting(true);
    try {
      const columnMapping = {
        Parent: "parentCode",
        Item: "parentName",
        "S. No.": "serialNo",
        Child: "childCode",
        "Child Name": "childName",
        UOM: "uom",
        QPV: "qty",
        L: "length",
        W: "width",
        T: "thickness",
      } as const;

      const rawData = await readBomExcel(file, columnMapping);

      const clean = (v: any) => String(v ?? "").trim();
      const num = (v: any) =>
        v === undefined || v === null || v === "" ? 0 : Number(v) || 0;
      const invalidRows: any[] = [];
      const rows: any[] = [];

      rawData.forEach((r: any) => {
        const p = clean(r.parentCode);
        const c = clean(r.childCode);

        if (p && c) {
          rows.push({
            excelRow: r.excelRow,
            parentCode: p,
            parentName: clean(r.parentName),
            serialNo: num(r.serialNo),
            childCode: c,
            childName: clean(r.childName),
            uom: clean(r.uom),
            qty: num(r.qty) || 1,
            length: num(r.length),
            width: num(r.width),
            thickness: num(r.thickness),
          });
          return;
        }

        // poori blank row => ignore
        if (!p && !c && !clean(r.parentName) && !clean(r.childName)) return;

        // half-filled row => error
        invalidRows.push({
          excelRow: r.excelRow,
          parentCode: p,
          childCode: c,
          missing: !p && !c ? "both" : !p ? "parent" : "child",
        });
      });

      if (rows.length === 0 && invalidRows.length === 0) {
        return toasterrormsg("No valid rows found in the file.");
      }

      // 2. Root parent dhundo (jo kisi ka child nahi hai)
      const childSet = new Set(rows.map((r) => r.childCode));
      const parentCodes = Array.from(new Set(rows.map((r) => r.parentCode)));
      const roots = parentCodes.filter((code) => !childSet.has(code));

      if (roots.length === 0 && invalidRows.length === 0) {
        return toasterrormsg(
          "Root parent not found. Please check Parent / Child codes.",
        );
      }

      // 3. Parent -> children map
      const childrenMap = new Map<string, typeof rows>();
      rows.forEach((r) => {
        if (!childrenMap.has(r.parentCode)) childrenMap.set(r.parentCode, []);
        childrenMap.get(r.parentCode)!.push(r);
      });

      const parentNameMap = new Map<string, string>();
      rows.forEach((r) => {
        if (!parentNameMap.has(r.parentCode)) {
          parentNameMap.set(r.parentCode, r.parentName);
        }
      });

      // 4. Har root ke liye pura tree (saare descendants) collect karo
      const boms = roots.map((rootCode) => {
        const components: typeof rows = [];
        const visited = new Set<string>();
        const queue = [rootCode];

        while (queue.length) {
          const current = queue.shift()!;
          if (visited.has(current)) continue;
          visited.add(current);
          (childrenMap.get(current) || []).forEach((child) => {
            components.push(child);
            queue.push(child.childCode);
          });
        }

        return {
          bomCode: rootCode,
          bomName: parentNameMap.get(rootCode) || rootCode,
          itemCode: rootCode,
          quantity: 1,
          unit: "NO",
          status: "Active",
          components,
        };
      });

      const response = await Post(
        "master/bom/bulk-import",
        { boms, invalidRows },
        false,
      );

      if (response?.data?.success) {
        toastsuccessmsg(
          response.data?.message || "BOMs imported successfully.",
        );
        closeImportModal();
        fetchAll();
      } else {
        handleImportReject(response?.data);
      }
    } catch (error: any) {
      // axios 400 pe throw karta hai => yahan se bhi same handler
      handleImportReject(error?.response?.data);
    } finally {
      setImporting(false);
    }
  };
  // ---- Fetch BOM2 items ----
  const fetchAll = async () => {
    setLoading(true);
    try {
      const [bomRes, subRes] = await Promise.all([
        Get("master/bom/list", {}, false),
        Get("master/bom/sub-bom/list", {}, false),
      ]);

      if (bomRes.data?.success) {
        setData((bomRes.data.data || []).map(mapApiBOM2ToBOM2));
      } else {
        toasterrormsg(bomRes.data?.message || "Failed to fetch BOM items.");
      }

      if (subRes.data?.success) {
        setSubBomData((subRes.data.data || []).map(mapApiBOM2ToBOM2));
      }
    } catch (error) {
      toasterrormsg("Something went wrong while fetching BOM data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredData = useMemo(() => {
    const source = activeTab === "bom" ? data : subBomData;

    return source.filter((item) => {
      if (
        filterItemName &&
        !item.itemName.toLowerCase().includes(filterItemName.toLowerCase())
      )
        return false;
      if (
        filterBOMName &&
        !item.bomName.toLowerCase().includes(filterBOMName.toLowerCase())
      )
        return false;
      if (filterStatus && item.status !== filterStatus) return false;
      return true;
    });
  }, [
    data,
    subBomData,
    filterItemName,
    filterBOMName,
    filterStatus,
    activeTab,
  ]);

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting, rowSelection },
    enableRowSelection: true,
    getRowId: (row) => row.id,
    meta: {
      viewRow: (row: BOM2) =>
        navigate(`/master/item-master/bom/view/${row.bomId}`),

      openEditDrawer: (row: BOM2) =>
        navigate(`/master/item-master/bom/edit/${row.bomId}`),

      deleteRow: async (row: Row<BOM2>) => {
        try {
          const response = await Delete(
            "master/bom/delete",
            { bomId: row.original.bomId },
            false,
          );
          if (response.data?.success) {
            toastsuccessmsg("BOM deleted successfully.");
            fetchAll();
          } else {
            toasterrormsg(response.data?.message || "Failed to delete BOM.");
          }
        } catch (error) {
          toasterrormsg("Something went wrong while deleting BOM.");
        }
      },
      deleteRows: async (rows) => {
        try {
          await Promise.all(
            rows.map((r) =>
              Delete("master/bom/delete", { bomId: r.original.bomId }, false),
            ),
          );
          toastsuccessmsg("Selected BOMs deleted successfully.");
          setRowSelection({});
          fetchAll();
        } catch (error) {
          toasterrormsg("Something went wrong while deleting BOMs.");
        }
      },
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
    <Page title="BOM">
      <div className="transition-content w-full pb-5">
        <MasterToolbar
          title="BOM"
          createLabel="Create BOM"
          searchPlaceholder="Search BOM items..."
          table={table}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          onCreate={() => navigate("/master/item-master/bom/create")}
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
            exportToExcel(filteredData, exportColumns, "bom2")
          }
          onExportPdf={() =>
            exportToPdf(filteredData, exportColumns, "BOM2 List", "bom2")
          }
          filterPanel={
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Item Name"
                value={filterItemName}
                onChange={(e) => setFilterItemName(e.target.value)}
                placeholder="Filter by item name"
              />
              <Input
                label="BOM Name"
                value={filterBOMName}
                onChange={(e) => setFilterBOMName(e.target.value)}
                placeholder="Filter by BOM name"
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

        {/* Hidden file input for import */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => {
            setImportFile(e.target.files?.[0] ?? null);
          }}
        />

        {/* Always visible tabs – BOM / Sub BOM */}
        <div className="dark:border-dark-500 mt-4 mb-4 flex cursor-pointer items-center gap-6 border-b border-gray-200 px-(--margin-x)">
          {/* BOM Tab */}
          <button
            type="button"
            onClick={() => setActiveTab("bom")}
            className={clsx(
              "relative flex cursor-pointer items-center gap-2 pb-3 text-sm font-medium transition-colors",
              activeTab === "bom"
                ? "text-primary-600 dark:text-primary-400"
                : "dark:text-dark-300 dark:hover:text-dark-100 text-gray-500 hover:text-gray-700",
            )}
          >
            <Boxes className="size-4" />
            <span>BOM</span>
            {activeTab === "bom" && (
              <span className="bg-primary-600 dark:bg-primary-400 absolute right-0 bottom-0 left-0 h-0.5 rounded-full" />
            )}
          </button>

          {/* Sub BOM Tab */}
          <button
            type="button"
            onClick={() => setActiveTab("subBom")}
            className={clsx(
              "relative flex cursor-pointer items-center gap-2 pb-3 text-sm font-medium transition-colors",
              activeTab === "subBom"
                ? "text-primary-600 dark:text-primary-400"
                : "dark:text-dark-300 dark:hover:text-dark-100 text-gray-500 hover:text-gray-700",
            )}
          >
            <GitBranch className="size-4" />
            <span>Sub BOM</span>
            {activeTab === "subBom" && (
              <span className="bg-primary-600 dark:bg-primary-400 absolute right-0 bottom-0 left-0 h-0.5 rounded-full" />
            )}
          </button>
        </div>

        <MasterTable
          table={table}
          columnCount={columns.length}
          emptyMessage={
            loading
              ? "Loading BOM items..."
              : activeTab === "bom"
                ? "No BOM items found. Click Create BOM to add one."
                : "No Sub BOM items found."
          }
        />
      </div>

      {/* Import Modal */}
      {importOpen &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto bg-black/50 px-4 pt-10">
            <div className="dark:bg-dark-700 w-full max-w-2xl rounded-lg bg-white shadow-xl">
              <div className="dark:border-dark-500 flex items-center justify-between border-b border-gray-200 px-6 py-4">
                <h3 className="text-lg font-semibold">Import BOM</h3>
                <button type="button" onClick={closeImportModal}>
                  <X className="size-5" />
                </button>
              </div>

              <div className="space-y-5 p-6">
                <button
                  type="button"
                  onClick={() => downloadBomImportTemplate()}
                  className="text-primary-600 flex cursor-pointer items-center gap-2 text-sm"
                >
                  <Download className="size-4" /> Download sample template
                </button>

                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="dark:border-dark-400 flex min-h-50 cursor-pointer flex-col items-center justify-center gap-3 rounded-md border-2 border-dashed border-gray-300 p-10 text-sm"
                >
                  <Upload className="size-6" />
                  <span className="text-sm">
                    {importFile
                      ? importFile.name
                      : "Select an Excel / CSV file"}
                  </span>
                </div>
              </div>

              {/* ---------- Import rules ---------- */}
              <div className="m-6 rounded-md border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 dark:border-blue-800 dark:bg-blue-900/20 dark:text-blue-100">
                <div className="mb-2 flex items-center gap-2 font-semibold">
                  <Info className="size-4" />
                  Before you import
                </div>

                <ul className="list-disc space-y-1 pl-5">
                  <li>
                    Use these exact columns:{" "}
                    <b>
                      Parent, Item, S. No., Child, Child Name, UOM, QPV, L, W, T
                    </b>
                    .
                  </li>
                  <li>
                    Every <b>Parent</b> and <b>Child</b> code must already exist
                    in <b>Item Master</b>.
                  </li>
                  <li>
                    <b>Child Name</b> must match the Item Master name
                    (capital/small letters and extra spaces are ignored). Parent{" "}
                    <b>Item</b> name must not be empty.
                  </li>
                  <li>
                    If even one row is wrong, the <b>whole file is rejected</b>{" "}
                    and nothing is saved.
                  </li>
                </ul>

                <button
                  type="button"
                  onClick={() => setShowMoreRules((v) => !v)}
                  className="mt-3 flex items-center gap-1 text-xs font-medium underline"
                >
                  {showMoreRules
                    ? "Hide full rules"
                    : "Show full rules and example"}
                  <ChevronDown
                    className={clsx(
                      "size-3.5 transition-transform",
                      showMoreRules && "rotate-180",
                    )}
                  />
                </button>

                {showMoreRules && (
                  <div className="mt-3 space-y-3 border-t border-blue-200 pt-3 dark:border-blue-800">
                    <ul className="list-disc space-y-1 pl-5">
                      <li>
                        The <b>sample template uses example codes</b>. Replace
                        them with codes from your Item Master, otherwise the
                        import will be rejected.
                      </li>
                      <li>
                        One row = one Parent → Child link. The Parent that is
                        never a Child anywhere in the file becomes the{" "}
                        <b>root</b> of the BOM.
                      </li>
                      <li>
                        Rows with an{" "}
                        <b>empty Parent or Child code are skipped</b>. A blank
                        row between groups is fine.
                      </li>
                      <li>
                        <b>S. No.</b> sets the order under a parent. <b>QPV</b>{" "}
                        is the quantity (blank = 1).
                      </li>
                      <li>
                        <b>L, W, T</b> (mm) are optional. Fill all three to
                        calculate weight from them, or leave them blank to use
                        the Item Master weight × QPV.
                      </li>
                      <li>
                        An item cannot be its own parent, directly or further up
                        the tree (circular references are rejected).
                      </li>
                      <li>
                        Keep the codes as <b>Text</b> in Excel so long codes and
                        leading zeros (like 00110) are not changed.
                      </li>
                      <li>
                        Only the <b>first sheet</b> is read. Allowed files:
                        .xlsx, .xls, .csv.
                      </li>
                      <li>
                        Imported BOMs are saved as <b>Pending</b> and{" "}
                        <b>Inactive</b> with no BOM Name/Code. Open each one,
                        click Edit, select the BOM Name (Finished Goods), set
                        the Status and Update.
                      </li>
                      <li>
                        A root that is already imported and still Pending cannot
                        be imported again. Edit or delete it first.
                      </li>
                    </ul>

                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="bg-blue-100 dark:bg-blue-900/40">
                            {[
                              "Parent",
                              "Item",
                              "S. No.",
                              "Child",
                              "Child Name",
                              "UOM",
                              "QPV",
                            ].map((h) => (
                              <th
                                key={h}
                                className="border border-blue-200 px-2 py-1 font-semibold dark:border-blue-800"
                              >
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {[
                            ["1643", "axle", "1", "693445", "spd", "pcs", "2"],
                            [
                              "1643",
                              "axle",
                              "2",
                              "697845",
                              "item kp",
                              "pcs",
                              "4",
                            ],
                            [
                              "697845",
                              "item kp",
                              "1",
                              "00110",
                              "item last",
                              "pcs",
                              "3",
                            ],
                          ].map((row, i) => (
                            <tr key={i}>
                              {row.map((cell, j) => (
                                <td
                                  key={j}
                                  className="border border-blue-200 px-2 py-1 dark:border-blue-800"
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <p className="mt-1 text-xs opacity-80">
                        Example only. Here 1643 is the root, and 697845 is both
                        a child of 1643 and a parent of 00110.
                      </p>
                    </div>
                  </div>
                )}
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
