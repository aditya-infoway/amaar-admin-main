export interface PartsIssue {
  id: string;
  issueNo: string;
  issueDate: string;
  jobCardNo: string;
  jobCardId?: string;          // NEW
  totalItems: number;
  partsIssueIds?: string[];
  totalQty: number;
  createdBy?: string;
  createdType?: string;
  createdAt?: string;
}

export const mapApiPartsIssueToPartsIssue = (item: any): PartsIssue => ({
  id: String(item.partsIssueId ?? item.id ?? ""),
  issueNo: item.issueNo ?? "",
  issueDate: item.issueDate ?? item.created ?? "",
  jobCardNo: item.jobCardNo ?? "",
  jobCardId: item.jobCardId != null ? String(item.jobCardId) : undefined,  // NEW
  totalItems: Number(item.totalItems ?? 0),
  totalQty: Number(item.totalQty ?? 0),
  createdBy: item.createdBy || "",
  createdType: item.createdType || "",
  createdAt: item.created,
});