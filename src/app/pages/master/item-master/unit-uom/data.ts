export interface Uom {
  id: string;
  uomName: string;
  status: string;
  createdBy?: string;
  createdType?: string;
  createdAt?: string;
}

export const emptyUom = (): Uom => ({
  id: "",
  uomName: "",
  status: "active",
  createdBy: "",
  createdType: "",
});

// API se aane wale raw row ko frontend type me map karta hai
export const mapApiUomToUom = (item: any): Uom => ({
  id: String(item.uomId),
  uomName: item.uomName || "",
  status: item.status || "active",
  createdBy: item.createdBy || "",
  createdType: item.createdType || "",
  createdAt: item.created,
});