import {
  Dialog,
  DialogPanel,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/solid";
import { Fragment } from "react";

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
  const isOpen = !!po;

  const info = po
    ? [
        ["PO Number", po.poNumber],
        ["PO Date", formatPoDate(po.poDate)],
        ["Required Date", formatPoDate(po.requiredDate || "")],
        ["Status", po.status],
        ["Delivery Location", po.branchName || "Main Branch"],
        ["Supplier", po.supplier?.accountName],
        ["Mobile", po.supplier?.mobileNo],
        ["GST No", po.supplier?.gstNo],
        ["Remarks", po.narration],
      ]
    : [];

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-100" onClose={onClose}>
        {/* Backdrop */}
        <TransitionChild
          as="div"
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
          className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm transition-opacity dark:bg-black/40"
        />

        {/* Drawer Panel */}
        <TransitionChild
          as={DialogPanel}
          enter="ease-out transform-gpu transition-transform duration-200"
          enterFrom="translate-x-full"
          enterTo="translate-x-0"
          leave="ease-in transform-gpu transition-transform duration-200"
          leaveFrom="translate-x-0"
          leaveTo="translate-x-full"
          className="dark:bg-dark-700 fixed top-0 right-0 flex h-full w-full transform-gpu flex-col bg-white transition-transform duration-200 lg:max-w-[60%]"
        >
          {/* Header */}
          <div className="dark:border-dark-500 bg-primary-600 flex shrink-0 items-center justify-between border-b border-gray-200 px-4 py-4 sm:px-5">
            <h3 className="text-lg font-semibold text-white">
              Purchase Order Details
            </h3>
            <Button
              onClick={onClose}
              variant="flat"
              isIcon
              className="size-6 rounded-full text-white"
            >
              <XMarkIcon className="size-4.5" />
            </Button>
          </div>

          {/* Body */}
          {po && (
            <div className="hide-scrollbar flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:px-5">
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

              {/* ✅ Table with internal vertical + horizontal scroll */}
              <div className="dark:border-dark-500 max-h-[50vh] overflow-auto rounded-lg border border-gray-200">
                <table className="w-full min-w-160 text-sm">
                  <thead className="dark:bg-dark-800 sticky top-0 z-10 bg-gray-50">
                    <tr>
                      {["#", "Item", "HSN", "Qty", "Rate", "GST %", "Total"].map(
                        (h) => (
                          <th
                            key={h}
                            className="px-3 py-2.5 text-left text-xs font-bold text-gray-500 uppercase"
                          >
                            {h}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {po.items.map((i: any, index) => (
                      <tr
                        key={i.purchaseOrderDetailsId ?? index}
                        className="dark:border-dark-500 border-t border-gray-100"
                      >
                        <td className="px-3 py-2">{index + 1}</td>
                        <td className="px-3 py-2">{i.itemName}</td>
                        <td className="px-3 py-2">{i.hsnCode || "—"}</td>
                        <td className="px-3 py-2">
                          {Number(i.qty)} {i.uom}
                        </td>
                        <td className="px-3 py-2">{num(i.rate)}</td>
                        <td className="px-3 py-2">{Number(i.gstPct)}%</td>
                        <td className="px-3 py-2 font-semibold">
                          {num(i.total)}
                        </td>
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
          )}

          {/* Footer */}
          <div className="dark:border-dark-500 flex shrink-0 justify-end gap-3 border-t border-gray-200 px-4 py-4 sm:px-5">
            <Button type="button" onClick={onClose}>
              Close
            </Button>
            <Button type="button" onClick={onPrint} color="primary">
              Print
            </Button>
          </div>
        </TransitionChild>
      </Dialog>
    </Transition>
  );
}