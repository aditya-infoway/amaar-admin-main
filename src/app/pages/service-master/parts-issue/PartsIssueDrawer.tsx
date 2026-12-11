import {
  Dialog,
  DialogPanel,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/solid";
import clsx from "clsx";
import { Fragment, useEffect, useState } from "react";

import { Button } from "@/components/ui";
import { Get, toasterrormsg } from "@/ApiHelper";
import { getOptionLabel, labourUnitOptions } from "../labour-code/data";

interface PartsIssueDrawerProps {
  isOpen: boolean;
  close: () => void;
  partsIssueIds: string[];
  jobCardId: string;
  jobCardNo: string;
}

type Tab = "parts" | "labour" | "summary";

const p2 = (n: number) => String(n).padStart(2, "0");

const fmtDateTime = (value?: string) => {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  const h = d.getHours();
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${p2(d.getDate())}-${p2(d.getMonth() + 1)}-${d.getFullYear()} ${p2(hh)}:${p2(d.getMinutes())} ${h >= 12 ? "PM" : "AM"}`;
};
// ek submit ki lines = same created (second tak) + same createdBy
const groupLabours = (rows: any[]) => {
  const map = new Map<string, any[]>();
  rows.forEach((r) => {
    const t = r.created ? new Date(r.created).getTime() : 0;
    const key = `${Math.floor(t / 1000)}-${r.createdBy}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(r);
  });
  return [...map.values()];
};
const money = (n: number) => `₹${(Number(n) || 0).toFixed(2)}`;

const Field = ({ label, value }: { label: string; value?: string }) => (
  <div>
    <p className="text-xs text-gray-500">{label}</p>
    <p className="dark:text-dark-100 text-sm font-medium text-gray-800">
      {value || "—"}
    </p>
  </div>
);

const SummaryCard = ({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) => (
  <div className="dark:border-dark-500 rounded-lg border border-gray-200 p-4">
    <p className="text-xs text-gray-500">{label}</p>
    <p className="mt-1 text-lg font-semibold">{value}</p>
  </div>
);

export function PartsIssueDrawer({
  isOpen,
  close,
  partsIssueIds,
  jobCardId,
  jobCardNo,
}: PartsIssueDrawerProps) {
  const [tab, setTab] = useState<Tab>("parts");
  const [loading, setLoading] = useState(false);
  const [issues, setIssues] = useState<any[]>([]);
  const [labours, setLabours] = useState<any[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    let mounted = true;
    setTab("parts");
    setIssues([]);
    setLabours([]);

    (async () => {
      try {
        setLoading(true);

        const issuePromise = Promise.all(
          partsIssueIds.map((id) => Get(`partsissue/${id}`, {}, false)),
        );
        const labourPromise = jobCardId
          ? Get("partsissue/labour/by-jobcard", { jobCardId }, false)
          : Promise.resolve(null);

        const [issueRes, labourRes] = await Promise.all([
          issuePromise,
          labourPromise,
        ]);
        if (!mounted) return;

        const list = issueRes
          .filter((r: any) => r?.data?.success)
          .map((r: any) => r.data.data);
        // purani issue upar, nayi neeche
        list.sort((a: any, b: any) =>
          String(a.created ?? a.issueDate ?? "").localeCompare(
            String(b.created ?? b.issueDate ?? ""),
          ),
        );
        setIssues(list);

        if (labourRes?.data?.success) setLabours(labourRes.data.data || []);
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
  }, [isOpen, partsIssueIds, jobCardId]);

  // ---- totals ----
  const partsItemCount = issues.reduce((s, d) => s + (d.items?.length || 0), 0);
  const partsQty = issues.reduce(
    (s, d) =>
      s +
      (d.items || []).reduce(
        (q: number, i: any) => q + (Number(i.qty) || 0),
        0,
      ),
    0,
  );
  const labourAmount = labours.reduce((s, l) => s + (Number(l.amount) || 0), 0);
  const labourTotal = labours.reduce((s, l) => s + (Number(l.total) || 0), 0);
  const labourTax = labourTotal - labourAmount;
  const labourQty = labours.reduce((s, l) => s + (Number(l.qty) || 0), 0);

  const tabs: { id: Tab; label: string }[] = [
    { id: "parts", label: `Parts Issues (${issues.length})` },
    { id: "labour", label: `Labour (${labours.length})` },
    { id: "summary", label: "Summary" },
  ];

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
              Job Card {jobCardNo || ""}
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

          {/* Tabs */}
          <div className="dark:border-dark-500 flex gap-1 border-b border-gray-200 px-4 sm:px-5">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={clsx(
                  "-mb-px border-b-2 px-4 py-3 text-sm font-medium",
                  tab === t.id
                    ? "border-primary-600 text-primary-600"
                    : "border-transparent text-gray-500 hover:text-gray-700",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="hide-scrollbar grow overflow-y-auto px-4 py-4 sm:px-5">
            {loading ? (
              <p className="py-10 text-center text-sm text-gray-500">
                Loading...
              </p>
            ) : (
              <>
                {/* ---------- PARTS ISSUES TAB ---------- */}
                {tab === "parts" &&
                  (issues.length === 0 ? (
                    <p className="py-10 text-center text-sm text-gray-500">
                      No parts issue for this job card.
                    </p>
                  ) : (
                    <div className="space-y-6">
                      {issues.map((d) => {
                        const items: any[] = d.items || [];
                        const qty = items.reduce(
                          (s, i) => s + (Number(i.qty) || 0),
                          0,
                        );
                        const isReturn = d.requestType === "Return";
                        return (
                          <div
                            key={d.partsIssueId ?? d.issueNo}
                            className="dark:border-dark-500 rounded-lg border border-gray-200"
                          >
                            <div className="dark:bg-dark-600 grid grid-cols-2 gap-4 rounded-t-lg bg-gray-50 p-4 sm:grid-cols-4">
                              <Field
                                label={isReturn ? "Return ID" : "Issue ID"}
                                value={d.issueNo}
                              />

                              <Field label="Type" value={d.requestType} />
                              <div>
                                <p className="text-xs text-gray-500">
                                  Store Manager
                                </p>
                                <div className="mt-1 flex flex-wrap gap-1">
                                  {(d.storeManagers || []).length ? (
                                    d.storeManagers.map((m: any) => (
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
                              <Field
                                label="Created On"
                                value={fmtDateTime(d.created ?? d.issueDate)}
                              />
                            </div>

                            <div className="max-h-64 overflow-auto">
                              <table className="dark:divide-dark-600 min-w-full divide-y divide-gray-200">
                                <thead className="dark:bg-dark-700 sticky top-0 z-10 bg-white">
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
                                        className="px-4 py-3 text-left text-xs font-semibold whitespace-nowrap uppercase"
                                      >
                                        {h}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="dark:divide-dark-600 divide-y divide-gray-200">
                                  {items.length === 0 ? (
                                    <tr>
                                      <td
                                        colSpan={6}
                                        className="px-4 py-6 text-center text-gray-500"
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

                            <p className="px-4 py-3 text-right text-sm font-medium">
                              Total Qty:{" "}
                              <span className="text-primary-600">{qty}</span>
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  ))}

                {/* ---------- LABOUR TAB ---------- */}
                {tab === "labour" &&
                  (labours.length === 0 ? (
                    <p className="py-10 text-center text-sm text-gray-500">
                      No labour for this job card.
                    </p>
                  ) : (
                    <div className="space-y-6">
                      {groupLabours(labours).map((group, gi) => {
                        const gQty = group.reduce(
                          (s, l) => s + (Number(l.qty) || 0),
                          0,
                        );
                        const gAmount = group.reduce(
                          (s, l) => s + (Number(l.amount) || 0),
                          0,
                        );
                        const gTotal = group.reduce(
                          (s, l) => s + (Number(l.total) || 0),
                          0,
                        );
                        return (
                          <div
                            key={gi}
                            className="dark:border-dark-500 rounded-lg border border-gray-200"
                          >
                            {/* Header */}
                            <div className="dark:bg-dark-600 grid grid-cols-2 gap-4 rounded-t-lg bg-gray-50 p-4 sm:grid-cols-3">
                              <Field
                                label="Created On"
                                value={fmtDateTime(group[0].created)}
                              />
                              <Field
                                label="Created By"
                                value={group[0].createdBy}
                              />
                              <Field
                                label="Created Type"
                                value={group[0].createdType}
                              />
                            </div>

                            {/* Table */}
                            <div className="max-h-64 overflow-auto">
                              <table className="w-full text-left text-sm">
                                <thead className="dark:bg-dark-700 sticky top-0 z-10 bg-white text-xs uppercase">
                                  <tr>
                                    <th className="px-3 py-2">#</th>
                                    <th className="px-3 py-2">Code</th>
                                    <th className="px-3 py-2">Labour</th>
                                    <th className="px-3 py-2">HSN</th>
                                    <th className="px-3 py-2">Unit</th>
                                    <th className="px-3 py-2 text-right">
                                      Qty
                                    </th>
                                    <th className="px-3 py-2 text-right">
                                      Rate
                                    </th>
                                    <th className="px-3 py-2 text-right">
                                      Amount
                                    </th>
                                    <th className="px-3 py-2 text-right">
                                      Tax
                                    </th>
                                    <th className="px-3 py-2 text-right">
                                      Total
                                    </th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {group.map((l, i) => (
                                    <tr
                                      key={l.partsIssueLabourId}
                                      className="dark:border-dark-500 border-t border-gray-200"
                                    >
                                      <td className="px-3 py-2">{i + 1}</td>
                                      <td className="px-3 py-2">
                                        {l.labourCode}
                                      </td>
                                      <td className="px-3 py-2">
                                        {l.labourName}
                                      </td>
                                      <td className="px-3 py-2">
                                        {l.hsnCode || "—"}
                                      </td>
                                      <td className="px-3 py-2">
                                        {getOptionLabel(
                                          labourUnitOptions,
                                          l.labourUnit,
                                        )}
                                      </td>
                                      <td className="px-3 py-2 text-right">
                                        {l.qty}
                                      </td>
                                      <td className="px-3 py-2 text-right">
                                        {Number(l.rate).toFixed(2)}
                                      </td>
                                      <td className="px-3 py-2 text-right">
                                        {Number(l.amount).toFixed(2)}
                                      </td>
                                      <td className="px-3 py-2 text-right">
                                        {l.taxPercent}%
                                      </td>
                                      <td className="px-3 py-2 text-right">
                                        {Number(l.total).toFixed(2)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                                <tfoot>
                                  <tr className="dark:border-dark-500 border-t border-gray-200 font-semibold">
                                    <td
                                      colSpan={5}
                                      className="px-3 py-2 text-right"
                                    >
                                      Total
                                    </td>
                                    <td className="px-3 py-2 text-right">
                                      {gQty}
                                    </td>
                                    <td />
                                    <td className="px-3 py-2 text-right">
                                      {gAmount.toFixed(2)}
                                    </td>
                                    <td />
                                    <td className="px-3 py-2 text-right">
                                      {gTotal.toFixed(2)}
                                    </td>
                                  </tr>
                                </tfoot>
                              </table>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}

                {/* ---------- SUMMARY TAB ---------- */}
                {tab === "summary" && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="mb-2 text-base font-semibold">Parts</h4>
                      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                        <SummaryCard
                          label="Total Issues"
                          value={issues.length}
                        />
                        <SummaryCard
                          label="Total Items"
                          value={partsItemCount}
                        />
                        <SummaryCard label="Total Qty" value={partsQty} />
                      </div>
                    </div>

                    <div>
                      <h4 className="mb-2 text-base font-semibold">Labour</h4>
                      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                        <SummaryCard
                          label="Labour Lines"
                          value={labours.length}
                        />
                        <SummaryCard
                          label="Amount"
                          value={money(labourAmount)}
                        />
                        <SummaryCard label="Tax" value={money(labourTax)} />
                        <SummaryCard
                          label="Labour Total"
                          value={money(labourTotal)}
                        />
                      </div>
                    </div>

                    <div className="bg-primary-600 flex items-center justify-between rounded-lg p-4 text-white">
                      <span className="text-sm font-medium">
                        Grand Total (Labour incl. tax)
                      </span>
                      <span className="text-2xl font-bold">
                        {money(labourTotal)}
                      </span>
                    </div>
                  </div>
                )}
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
