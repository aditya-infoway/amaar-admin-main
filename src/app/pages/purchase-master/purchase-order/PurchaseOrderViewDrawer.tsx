import { Button } from "@/components/ui";

export const formatPoDate = (value: string) => {
  const d = new Date(value);
  if (!value || isNaN(d.getTime())) return "-";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}`;
};

const num = (v: number | string | undefined) =>
  Number(v || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export type PoDetails = {
  poNumber: string;
  poDate: string;
  gstAmount?: number | string;
  supplier?: { accountName?: string; mobileNo?: string; gstNo?: string } | null;
  items: any[];
  purchaseOrderId: number;
  requiredDate?: string;
  branchName?: string;
  narration?: string;
  status?: string;
  grandTotal?: number | string;
  taxableValue?: number | string;
};

export function PurchaseOrderViewDrawer({
  po,
  onClose,
  onPrint,
}: {
  po: PoDetails | null;
  onClose: () => void;
  onPrint: () => void;
}) {
  if (!po) return null;

  const info = [
    ["PO Number", po.poNumber],
    ["PO Date", formatPoDate(po.poDate)],
    ["Required Date", formatPoDate(po.requiredDate || "")],
    ["Status", po.status],
    ["Delivery Location", po.branchName || "Main Branch"],
    ["Supplier", po.supplier?.accountName],
    ["Mobile", po.supplier?.mobileNo],
    ["GST No", po.supplier?.gstNo],
    ["Remarks", po.narration],
  ];

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40" onClick={onClose} />
      <div className="dark:bg-dark-700 fixed top-0 right-0 z-100 flex h-full w-full flex-col bg-white shadow-2xl lg:w-[60%]">
        <div className="bg-primary flex shrink-0 items-center justify-between px-5 py-4 text-white">
          <h3 className="text-base font-bold">Purchase Order Details</h3>
          <button type="button" onClick={onClose} className="cursor-pointer text-xl">
            ×
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-auto p-5">
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {info.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-gray-400">{label}</dt>
                <dd className="dark:text-dark-50 text-sm font-semibold text-gray-800">
                  {value || "—"}
                </dd>
              </div>
            ))}
          </dl>

          <div className="dark:border-dark-500 overflow-x-auto rounded-lg border border-gray-200">
            <table className="w-full min-w-160 text-sm">
              <thead className="dark:bg-dark-800 bg-gray-50">
                <tr>
                  {["#", "Item", "HSN", "Qty", "Rate", "GST %", "Total"].map((h) => (
                    <th key={h} className="px-3 py-2.5 text-left text-xs font-bold text-gray-500 uppercase">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {po.items.map((i: any, index) => (
                  <tr key={i.purchaseOrderDetailsId ?? index} className="dark:border-dark-500 border-t border-gray-100">
                    <td className="px-3 py-2">{index + 1}</td>
                    <td className="px-3 py-2">{i.itemName}</td>
                    <td className="px-3 py-2">{i.hsnCode || "—"}</td>
                    <td className="px-3 py-2">{Number(i.qty)} {i.uom}</td>
                    <td className="px-3 py-2">{num(i.rate)}</td>
                    <td className="px-3 py-2">{Number(i.gstPct)}%</td>
                    <td className="px-3 py-2 font-semibold">{num(i.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="ml-auto max-w-xs space-y-1 text-sm">
            {[
              ["Taxable", po.taxableValue],
              ["GST", po.gstAmount],
              ["Grand Total", po.grandTotal],
            ].map(([label, value]) => (
              <div key={label as string} className="flex justify-between">
                <span className="text-gray-500">{label}</span>
                <strong>₹ {num(value as string)}</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="dark:border-dark-500 flex shrink-0 justify-end gap-3 border-t border-gray-100 px-5 py-4">
          <Button variant="outlined" onClick={onClose}>Close</Button>
          <Button color="primary" onClick={onPrint}>Print</Button>
        </div>
      </div>
    </>
  );
}