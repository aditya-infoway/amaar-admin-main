export interface RfqItem {
  id: string; // temporary id for frontend
  itemId: number;
  itemCode: string;
  itemName: string;
  hsn: string;
  unit: string;
  qty: number;
  gstPct: number;
  supplierId?: number;
  supplierName?: string;
  suppliers: { supplierId: number; supplierName: string }[];
}

export interface RfqFormData {
  id?: string;
  indentId: string | null;
  rfqDate: string;
  rfqNumber: string;
  items: RfqItem[];
}

export interface RfqListRow {
  id: string;
  rfqNumber: string;
  rfqDate: string;
  indentNo: string;
  totalItems: number;
  status: string;
  createdBy: string;
  createdType: string;
}

export const emptyRfqItem = (): RfqItem => ({
  id: "",
  itemId: 0,
  itemCode: "",
  itemName: "",
  hsn: "",
  unit: "",
  qty: 1,
  gstPct: 0,
  suppliers: [],
});
