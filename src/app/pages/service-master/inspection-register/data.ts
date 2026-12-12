// data.ts

export interface Inspection {
  id: string;
  inspectionNo: string;
  inspectionDate: string;
  inspectionTime: string;
  customerName: string;
  vehicleNumber: string;
  vehicleModel: string;
  kmReading: string;
  oilLeakage: string;
  createdBy: string;
  createdType: string;
  createdAt: string;
}

export const mapApiInspectionToInspection = (item: any): Inspection => ({
  id: String(item.inspectionId ?? item.id ?? ""),
  inspectionNo: item.inspectionNo ?? "",
  inspectionDate: item.inspectionDate ?? "",
  inspectionTime: item.inspectionTime ?? "",
  customerName: item.customerName ?? "",
  vehicleNumber: item.vehicleNumber ?? "",
  vehicleModel: item.vehicleModel ?? "",
  kmReading: item.kmReading ?? "",
  oilLeakage: item.oilLeakage ?? "",
  createdBy: item.createdBy ?? "",
  createdType: item.createdType ?? "",
  createdAt: item.created ?? "",
});

// ---- Dropdown options ----
export const conditionOptions = [
  { id: "Ok", label: "Ok" },
  { id: "Not Ok", label: "Not Ok" },
  { id: "Need Repair", label: "Need Repair" },
  { id: "Not Applicable", label: "Not Applicable" },
];

// Label me "Condition" word nahi aayega
export const conditionFields = [
  { name: "engine", label: "Engine" },
  { name: "gearbox", label: "Gearbox" },
  { name: "brake", label: "Brake" },
  { name: "hydraulicSystem", label: "Hydraulic System" },
  { name: "suspension", label: "Suspension" },
  { name: "electricalSystem", label: "Electrical System" },
  { name: "tyre", label: "Tyre" },
  { name: "bodyChassis", label: "Body / Chassis" },
] as const;

export const yesNoOptions = [
  { id: "Yes", label: "Yes" },
  { id: "No", label: "No" },
];