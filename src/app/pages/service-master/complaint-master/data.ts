export interface Complaint {
  id: string;
  complaintName: string;
  createdBy?: string;
  createdType?: string;
  status: string;
  createdAt?: string;
}

export const emptyComplaint = (): Complaint => ({
  id: "",
  complaintName: "",
  createdBy: "",
  createdType: "",
  status: "active",
});

export const mapApiComplaintToComplaint = (item: any): Complaint => ({
  id: String(item.complaintId),
  complaintName: item.complaintName,
  createdBy: item.createdBy || "",
  createdType: item.createdType || "",
  status: item.status,
  createdAt: item.created,
});