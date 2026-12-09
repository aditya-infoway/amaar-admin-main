export interface ServiceType {
  id: string;
  serviceTypeName: string;
  createdBy?: string;
  createdType?: string;
  status: string;
  createdAt?: string;
}

export const emptyServiceType = (): ServiceType => ({
  id: "",
  serviceTypeName: "",
  createdBy: "",
  createdType: "",
  status: "active",
});

export const mapApiServiceTypeToServiceType = (item: any): ServiceType => ({
  id: String(item.serviceTypeId),
  serviceTypeName: item.serviceTypeName,
  createdBy: item.createdBy || "",
  createdType: item.createdType || "",
  status: item.status,
  createdAt: item.created,
});