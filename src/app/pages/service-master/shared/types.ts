// shared/types.ts

export interface JobCard {
  id: string;
  jobCardDate: string;
  jobCardType: string;
  jobCardNo: string;
  gateEntryNo: string;
  customerName: string;
  mobileNumber: string;
  gstin: string;
  vehicleProduct: string;
  chassisNumber: string;
  registrationNumber: string;
  vehicleModel: string;
  odometerReading: string;
  complaintDetails: string;
  serviceCategory: string;
  initialInspectionRemarks: string;
  diagnosis: string;
  serviceAdvisor: string;
  supervision: string;
  priority: string;
  expectedDeliveryDate: string;
  status: string;
}

export const mapApiJobCardToJobCard = (apiData: any): JobCard => ({
  id: String(apiData.id || apiData.jobCardId || ""),
  jobCardDate: apiData.jobCardDate || "",
  jobCardType: apiData.jobCardType || "",
  jobCardNo: apiData.jobCardNo || "",
  gateEntryNo: apiData.gateEntryNo || "",
  customerName: apiData.customerName || "",
  mobileNumber: apiData.mobileNumber || "",
  gstin: apiData.gstin || "",
  vehicleProduct: apiData.vehicleProduct || "",
  chassisNumber: apiData.chassisNumber || "",
  registrationNumber: apiData.registrationNumber || "",
  vehicleModel: apiData.vehicleModel || "",
  odometerReading: apiData.odometerReading || "",
  complaintDetails: apiData.complaintDetails || "",
  serviceCategory: apiData.serviceCategory || "",
  initialInspectionRemarks: apiData.initialInspectionRemarks || "",
  diagnosis: apiData.diagnosis || "",
  serviceAdvisor: apiData.serviceAdvisor || "",
  supervision: apiData.supervision || "",
  priority: apiData.priority || "Normal",
  expectedDeliveryDate: apiData.expectedDeliveryDate || "",
  status: apiData.status || "active",
});
