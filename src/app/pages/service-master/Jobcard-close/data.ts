export interface JobCardClose {
  id: string;
  closeNo: string;
  closeDate: string;
  jobCardNo: string;
  jobCardId?: string;
  totalItems: number;
  totalQty: number;
  labourTotal: number;
  createdBy?: string;
  createdAt?: string;
}

export const mapApiJobCardClose = (item: any): JobCardClose => ({
  id: String(item.jobCardCloseId ?? item.id ?? ""),
  closeNo: item.closeNo ?? "",
  closeDate: item.closeDate ?? item.created ?? "",
  jobCardNo: item.jobCardNo ?? "",
  jobCardId: item.jobCardId != null ? String(item.jobCardId) : undefined,
  totalItems: Number(item.totalItems ?? 0),
  totalQty: Number(item.totalQty ?? 0),
  labourTotal: Number(item.labourTotal ?? 0),
  createdBy: item.createdBy || "",
  createdAt: item.created,
});