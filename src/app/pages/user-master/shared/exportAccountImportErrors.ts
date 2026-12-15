import * as XLSX from "xlsx";

export type AccountImportError = {
  excelRow?: number | null;
  accountName?: string;
  column?: string;
  reason?: string;
  suggestion?: string;
};

export function downloadAccountImportErrorExcel(errors: AccountImportError[]) {
  const sorted = [...errors].sort(
    (a, b) => (a.excelRow ?? 1e9) - (b.excelRow ?? 1e9),
  );

  const rows = sorted.map((e) => ({
    "Excel Row": e.excelRow ?? "-",
    "Account Name": e.accountName ?? "",
    "Error Column": e.column ?? "",
    Error: e.reason ?? "Unknown error",
    "How to Fix": e.suggestion ?? "",
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = [{ wch: 10 }, { wch: 28 }, { wch: 18 }, { wch: 60 }, { wch: 60 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Import Errors");
  XLSX.writeFile(wb, `account-import-errors-${Date.now()}.xlsx`);
}