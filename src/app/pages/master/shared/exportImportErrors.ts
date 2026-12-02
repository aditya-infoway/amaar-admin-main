import * as XLSX from "xlsx";

export type ImportError = {
  excelRow?: number | null;
  parentCode?: string;
  childCode?: string;
  column?: string;
  reason?: string;
  suggestion?: string;
};

export function downloadImportErrorExcel(errors: ImportError[]) {
  const sorted = [...errors].sort(
    (a, b) => (a.excelRow ?? 1e9) - (b.excelRow ?? 1e9),
  );

  const rows = sorted.map((e) => ({
    "Excel Row": e.excelRow ?? "-",
    Parent: e.parentCode ?? "",
    Child: e.childCode ?? "",
    "Error Column": e.column ?? "",
    Error: e.reason ?? "Unknown error",
    "How to Fix": e.suggestion ?? "",
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = [
    { wch: 10 }, { wch: 18 }, { wch: 18 },
    { wch: 14 }, { wch: 60 }, { wch: 70 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Import Errors");
  XLSX.writeFile(wb, `bom-import-errors-${Date.now()}.xlsx`);
}