export interface Option {
  id: string;
  label: string;
}

export const labourCategoryOptions: Option[] = [
  { id: "mechanical", label: "Mechanical" },
  { id: "electrical", label: "Electrical" },
  { id: "hydraulic", label: "Hydraulic" },
  { id: "fabrication", label: "Fabrication" },
  { id: "welding", label: "Welding" },
  { id: "painting", label: "Painting" },
  { id: "general_service", label: "General Service" },
];

export const labourDepartmentOptions: Option[] = [
  { id: "mechanical", label: "Mechanical" },
  { id: "electrical", label: "Electrical" },
  { id: "hydraulic", label: "Hydraulic" },
  { id: "fabrication", label: "Fabrication" },
  { id: "paint_shop", label: "Paint Shop" },
  { id: "general", label: "General" },
];

export const labourVehicleTypeOptions: Option[] = [
  { id: "tipper", label: "Tipper" },
  { id: "trailer", label: "Trailer" },
  { id: "side_wall", label: "Side Wall" },
];

export const labourUnitOptions: Option[] = [
  { id: "per_hour", label: "Per Hour" },
  { id: "per_job", label: "Per Job" },
  { id: "per_vehicle", label: "Per Vehicle" },
  { id: "per_piece", label: "Per Piece" },
  { id: "per_km", label: "Per KM" },
];

export const labourRateTypeOptions: Option[] = [
  { id: "fixed_rate", label: "Fixed Rate" },
  { id: "hourly_rate", label: "Hourly Rate" },
  { id: "quantity_based", label: "Quantity Based" },
];

export const labourTaxOptions: Option[] = [
  { id: "0", label: "0%" },
  { id: "5", label: "5%" },
  { id: "12", label: "12%" },
  { id: "18", label: "18%" },
  { id: "28", label: "28%" },
];

export const getOptionLabel = (options: Option[], id: string): string =>
  options.find((o) => o.id === id)?.label || id || "—";

export interface LabourCode {
  id: string;
  labourId: string; // FY wala number, jaise 26-27/001
  labourCode: string;
  hsnCode: string;
  labourName: string;
  labourCategory: string;
  department: string;
  vehicleTypes: string[];
  labourUnit: string;
  rateType: string;
  labourCharge: string;
  taxPercent: string;
  createdBy?: string;
  createdType?: string;
  status: string;
  createdAt?: string;
}

export const emptyLabourCode = (): LabourCode => ({
  id: "",
  labourId: "",
  labourCode: "",
  hsnCode: "",
  labourName: "",
  labourCategory: "",
  department: "",
  vehicleTypes: [],
  labourUnit: "",
  rateType: "",
  labourCharge: "",
  taxPercent: "0",
  createdBy: "",
  createdType: "",
  status: "active",
});

// Backend vehicleTypes comma-separated string me bhejega: "tipper,trailer"
export const mapApiLabourCodeToLabourCode = (item: any): LabourCode => ({
  id: String(item.labourCodeId),
  labourId: item.labourId || "",
  labourCode: item.labourCode || "",
  hsnCode: item.hsnCode || "",
  labourName: item.labourName || "",
  labourCategory: item.labourCategory || "",
  department: item.department || "",
  vehicleTypes: item.vehicleTypes
    ? String(item.vehicleTypes)
        .split(",")
        .map((v: string) => v.trim())
        .filter(Boolean)
    : [],
  labourUnit: item.labourUnit || "",
  rateType: item.rateType || "",
  labourCharge:
    item.labourCharge != null ? String(Number(item.labourCharge)) : "0",
  taxPercent: item.taxPercent != null ? String(Number(item.taxPercent)) : "0",
  createdBy: item.createdBy || "",
  createdType: item.createdType || "",
  status: item.status,
  createdAt: item.created,
});
