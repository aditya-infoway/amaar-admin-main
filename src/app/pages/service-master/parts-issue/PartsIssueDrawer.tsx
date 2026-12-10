import {
  Dialog,
  DialogPanel,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/solid";
import { Fragment, useEffect, useState } from "react";

import { Button } from "@/components/ui";
import { Get, toasterrormsg } from "@/ApiHelper";

interface PartsIssueDrawerProps {
  isOpen: boolean;
  close: () => void;
  partsIssueId: string | null;
}

const fmtDate = (value?: string) => {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}`;
};

const Field = ({ label, value }: { label: string; value?: string }) => (
  <div>
    <p className="text-xs text-gray-500">{label}</p>
    <p className="dark:text-dark-100 text-sm font-medium text-gray-800">
      {value || "—"}
    </p>
  </div>
);

export function PartsIssueDrawer({
  isOpen,
  close,
  partsIssueId,
}: PartsIssueDrawerProps) {
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<any>(null);

  useEffect(() => {
    if (!isOpen || !partsIssueId) return;
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setDetail(null);
        const res = await Get(`partsissue/${partsIssueId}`, {}, false);
        if (!mounted) return;
        if (res?.data?.success) setDetail(res.data.data);
        else toasterrormsg(res?.data?.message || "Failed to load details.");
      } catch (e: any) {
        if (mounted)
          toasterrormsg(e?.response?.data?.message || "Something went wrong.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [isOpen, partsIssueId]);

  const isReturn = detail?.requestType === "Return";
  const items: any[] = detail?.items || [];
  const totalQty = items.reduce((s, i) => s + (Number(i.qty) || 0), 0);

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-100" onClose={close}>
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

        <TransitionChild
          as={DialogPanel}
          enter="ease-out transform-gpu transition-transform duration-200"
          enterFrom="translate-x-full"
          enterTo="translate-x-0"
          leave="ease-in transform-gpu transition-transform duration-200"
          leaveFrom="translate-x-0"
          leaveTo="translate-x-full"
          className="dark:bg-dark-700 fixed top-0 right-0 flex h-full w-full max-w-3xl transform-gpu flex-col bg-white transition-transform duration-200"
        >
          {/* Header */}
          <div className="dark:border-dark-500 bg-primary-600 flex items-center justify-between border-b border-gray-200 px-4 py-4 sm:px-5">
            <h3 className="text-lg font-semibold text-white">
              {isReturn ? "Parts Return Details" : "Parts Issue Details"}
            </h3>
            <Button
              onClick={close}
              variant="flat"
              isIcon
              className="size-6 rounded-full text-white"
            >
              <XMarkIcon className="size-4.5" />
            </Button>
          </div>

          <div className="hide-scrollbar grow overflow-y-auto px-4 py-4 sm:px-5">
            {loading || !detail ? (
              <p className="py-10 text-center text-sm text-gray-500">
                {loading ? "Loading..." : "No details found."}
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  <Field
                    label={isReturn ? "Return ID" : "Issue ID"}
                    value={detail.issueNo}
                  />
                  <Field
                    label={isReturn ? "Return Date" : "Issue Date"}
                    value={fmtDate(detail.issueDate)}
                  />
                  <Field label="Type" value={detail.requestType} />
                  <Field label="Job Card No." value={detail.jobCardNo} />
                  <div className="col-span-2">
                    <p className="text-xs text-gray-500">Store Manager</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {(detail.storeManagers || []).length ? (
                        detail.storeManagers.map((m: any) => (
                          <span
                            key={m.id}
                            className="bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400 rounded-full px-2 py-0.5 text-xs font-medium"
                          >
                            {m.name}
                          </span>
                        ))
                      ) : (
                        <span className="text-sm">—</span>
                      )}
                    </div>
                  </div>
                </div>

                <h4 className="mt-6 mb-2 text-base font-semibold text-gray-800 dark:text-gray-200">
                  Items
                </h4>

                <div className="dark:border-dark-600 max-h-96 overflow-auto rounded-lg border border-gray-200">
                  <table className="dark:divide-dark-600 min-w-full divide-y divide-gray-200">
                    <thead className="sticky top-0 z-10">
                      <tr>
                        {[
                          "Item Code",
                          "Item Name",
                          "HSN Code",
                          "Unit",
                          "Location",
                          "Qty",
                        ].map((h) => (
                          <th
                            key={h}
                            className="dark:bg-dark-700 bg-gray-50 px-4 py-3 text-left text-xs font-semibold uppercase"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="dark:divide-dark-600 dark:bg-dark-800 divide-y divide-gray-200 bg-white">
                      {items.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-4 py-8 text-center text-gray-500"
                          >
                            No items.
                          </td>
                        </tr>
                      ) : (
                        items.map((row) => (
                          <tr key={row.partsIssueItemId}>
                            <td className="px-4 py-3 text-sm">
                              {row.itemCode || "—"}
                            </td>
                            <td className="px-4 py-3 text-sm">
                              {row.itemName || "—"}
                            </td>
                            <td className="px-4 py-3 text-sm">
                              {row.hsnCode || "—"}
                            </td>
                            <td className="px-4 py-3 text-sm">
                              {row.unit || "—"}
                            </td>
                            <td className="px-4 py-3 text-sm">
                              {row.itemLocation || "—"}
                            </td>
                            <td className="text-primary-600 px-4 py-3 text-sm font-bold">
                              {Number(row.qty)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <p className="mt-3 text-right text-sm font-medium">
                  Total Qty: <span className="text-primary-600">{totalQty}</span>
                </p>
              </>
            )}
          </div>

          <div className="dark:border-dark-500 flex justify-end border-t border-gray-200 px-4 py-4 sm:px-5">
            <Button type="button" onClick={close}>
              Close
            </Button>
          </div>
        </TransitionChild>
      </Dialog>
    </Transition>
  );
}