export interface JobType {
  id: string;
  jobTypeName: string;
  createdBy?: string;
  createdType?: string;
  status: string;
  createdAt?: string;
}

export const emptyJobType = (): JobType => ({
  id: "",
  jobTypeName: "",
  createdBy: "",
  createdType: "",
  status: "active",
});

export const mapApiJobTypeToJobType = (item: any): JobType => ({
  id: String(item.jobTypeId),
  jobTypeName: item.jobTypeName,
  createdBy: item.createdBy || "",
  createdType: item.createdType || "",
  status: item.status,
  createdAt: item.created,
});