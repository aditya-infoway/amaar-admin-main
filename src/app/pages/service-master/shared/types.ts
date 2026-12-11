// shared/types.ts

export interface JobCard {
  id: string;
  jobCardNo: string;
  jobCardDate: string;
  jobCardTime: string;
  inspectionId: string;
  gatePassNo: string;
  customerName: string;
  vehicleNumber: string;
  registrationNumber: string; // list me "Reg. No." (vehicleNumber jaisi hi value)
  vehicleModel: string;
  priority: string;
  serviceAdvisor: string;
  status: string; // jobCardStatus: Open / In Progress / ...
  createdBy: string;
  createdType: string;
  createdAt: string;
}

export const mapApiJobCardToJobCard = (apiData: any): JobCard => ({
  id: String(apiData.jobCardId ?? apiData.id ?? ""),
  jobCardNo: apiData.jobCardNo ?? "",
  jobCardDate: apiData.jobCardDate ?? "",
  jobCardTime: apiData.jobCardTime ?? "",
  inspectionId: String(apiData.inspectionId ?? ""),
  gatePassNo: apiData.gatePassNo ?? "",
  customerName: apiData.customerName ?? "",
  vehicleNumber: apiData.vehicleNumber ?? "",
  registrationNumber: apiData.registrationNumber ?? apiData.vehicleNumber ?? "",
  vehicleModel: apiData.vehicleModel ?? "",
  priority: apiData.priority ?? "Normal",
  serviceAdvisor: apiData.serviceAdvisor ?? "",
  status: apiData.jobCardStatus ?? "",
  createdBy: apiData.createdBy ?? "",
  createdType: apiData.createdType ?? "",
  createdAt: apiData.created ?? "",
});