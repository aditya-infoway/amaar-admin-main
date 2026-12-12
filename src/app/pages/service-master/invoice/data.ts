export interface Invoice {
  id: string;
  invoiceNo: string;
  invoiceDate: string;
  jobCardNo: string;
  jobCardId?: string;
  partyName: string;
  terms: string;
  labourAmount: string;
  partsAmount: string;
  cgstAmount: string;
  sgstAmount: string;
  igstAmount: string;
  totalAmount: string;
  narration?: string;
  status: string;
  createdBy?: string;
  createdType?: string;
}

const money = (v: any) => Number(v ?? 0).toFixed(2);

export const mapApiInvoice = (item: any): Invoice => ({
  id: String(item.invoiceId ?? item.id ?? ""),
  invoiceNo: item.invoiceNo ?? "",
  invoiceDate: item.invoiceDate ?? item.created ?? "",
  jobCardNo: item.jobCardNo ?? "",
  jobCardId: item.jobCardId != null ? String(item.jobCardId) : undefined,
  partyName: item.partyName ?? "",
  terms: item.terms ?? "",
  labourAmount: money(item.labourAmount),
  partsAmount: money(item.partsAmount),
  cgstAmount: money(item.cgst ?? item.cgstAmount),
  sgstAmount: money(item.sgst ?? item.sgstAmount),
  igstAmount: money(item.igst ?? item.igstAmount),
  totalAmount: money(item.totalAmount),
  narration: item.narration ?? "",
  status: item.status ?? "Pending",
  createdBy: item.createdBy || "",
  createdType: item.createdType || "",
});

export const emptyInvoice = (): Invoice => ({
  id: "",
  invoiceNo: "",
  invoiceDate: "",
  jobCardNo: "",
  partyName: "",
  terms: "",
  labourAmount: "",
  partsAmount: "",
  cgstAmount: "",
  sgstAmount: "",
  igstAmount: "",
  totalAmount: "",
  status: "",
});