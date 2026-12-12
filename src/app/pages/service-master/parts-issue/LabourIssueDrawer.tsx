import {
  Dialog,
  DialogPanel,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import { CheckIcon, XMarkIcon } from "@heroicons/react/24/solid";
import { TrashIcon } from "@heroicons/react/24/outline";
import { Fragment, useEffect, useState } from "react";

import { Combobox } from "@/components/shared/form/StyledCombobox";
import { Button, Input } from "@/components/ui";
import { Get, Post, toasterrormsg, toastsuccessmsg } from "@/ApiHelper";
import { getOptionLabel, labourUnitOptions } from "../labour-code/data";

interface Option {
  id: string;
  label: string;
}

interface LabourMaster {
  id: string;
  labourCode: string;
  labourName: string;
  hsnCode: string;
  labourUnit: string;
  taxPercent: string;
  labourCharge: string;
}

interface LabourRow {
  labourCodeId: string;
  labourCode: string;
  labourName: string;
  hsnCode: string;
  labourUnit: string;
  taxPercent: number;
  qty: number;
  rate: number;
  amount: number;
  total: number;
}

interface LabourIssueDrawerProps {
  isOpen: boolean;
  close: () => void;
  onSaved?: () => void;
}

const num = (v: string | number) => {
  const n = Number(v);
  return isNaN(n) ? 0 : n;
};

export function LabourIssueDrawer({
  isOpen,
  close,
  onSaved,
}: LabourIssueDrawerProps) {
  const [jobCards, setJobCards] = useState<Option[]>([]);
  const [labours, setLabours] = useState<LabourMaster[]>([]);

  const [jobCard, setJobCard] = useState<Option | null>(null);
  const [labour, setLabour] = useState<LabourMaster | null>(null);
  const [qty, setQty] = useState("1");
  const [rate, setRate] = useState("");

  const [rows, setRows] = useState<LabourRow[]>([]);
  const [errors, setErrors] = useState<{
    jobCard?: string;
    labour?: string;
    qty?: string;
    rate?: string;
  }>({});
  const [saving, setSaving] = useState(false);

  // Drawer khulte hi Job Card + Labour list lao
  useEffect(() => {
    if (!isOpen) return;

    // Labour list
    (async () => {
      try {
        const lb = await Get("master/labourcode/list", {}, false);
        if (lb.data?.success) {
          setLabours(
            (lb.data.data || [])
              .filter((l: any) => String(l.status).toLowerCase() === "active")
              .map((l: any) => ({
                id: String(l.labourCodeId),
                labourCode: l.labourCode || "",
                labourName: l.labourName || "",
                hsnCode: l.hsnCode || "",
                labourUnit: l.labourUnit || "",
                labourCharge: String(Number(l.labourCharge ?? 0)),
                taxPercent: String(Number(l.taxPercent ?? 0)),
              })),
          );
        }
      } catch {
        toasterrormsg("Something went wrong while loading labours.");
      }
    })();

    // Job card list
    (async () => {
      try {
        const jc = await Get(
          "job-card/list",
          { excludeStatus: "Closed" }, // ← yeh add kiya
          false,
        );
        if (jc.data?.success) {
          setJobCards(
            (jc.data.data || []).map((j: any) => {
              const id = j.jobCardId ?? j.id;
              return {
                id: String(id),
                label: String(j.jobCardNo ?? j.jobCardNumber ?? j.jobNo ?? id),
              };
            }),
          );
        }
      } catch {
        toasterrormsg("Something went wrong while loading job cards.");
      }
    })();
  }, [isOpen]);

  const resetEntry = () => {
    setLabour(null);
    setQty("1");
    setRate("");
    setErrors((e) => ({
      ...e,
      labour: undefined,
      qty: undefined,
      rate: undefined,
    }));
  };

  const handleClose = () => {
    setJobCard(null);
    setRows([]);
    resetEntry();
    setErrors({});
    close();
  };

  // Job Card badalne par purani rows clear (ek submit = ek job card)
  const handleJobCardChange = (item: Option | null) => {
    if (rows.length && item?.id !== jobCard?.id) setRows([]);
    setJobCard(item);
    setErrors((e) => ({ ...e, jobCard: undefined }));
  };
  const handleLabourChange = (item: LabourMaster | null) => {
    setLabour(item);
    setRate(item ? item.labourCharge : "");
    setErrors((e) => ({ ...e, labour: undefined }));
  };

  // ✔ check button: row table me add
  const handleAdd = () => {
    const next: typeof errors = {};
    if (!jobCard) next.jobCard = "Job Card is required";
    if (!labour) next.labour = "Labour is required";
    if (num(qty) <= 0) next.qty = "Qty must be greater than 0";
    if (num(rate) <= 0) next.rate = "Rate must be greater than 0";
    setErrors(next);
    if (Object.keys(next).length || !labour) return;

    if (rows.some((r) => r.labourCodeId === labour.id)) {
      setErrors({ labour: "This labour is already added." });
      return;
    }

    const amount = num(qty) * num(rate);
    const tax = num(labour.taxPercent);
    setRows((prev) => [
      ...prev,
      {
        labourCodeId: labour.id,
        labourCode: labour.labourCode,
        labourName: labour.labourName,
        hsnCode: labour.hsnCode,
        labourUnit: labour.labourUnit,
        taxPercent: tax,
        qty: num(qty),
        rate: num(rate),
        amount,
        total: amount + (amount * tax) / 100,
      },
    ]);
    resetEntry();
  };

  const handleRemove = (labourCodeId: string) =>
    setRows((prev) => prev.filter((r) => r.labourCodeId !== labourCodeId));

  const grandTotal = rows.reduce((s, r) => s + r.total, 0);

  // Final submit
  const handleSubmit = async () => {
    if (!jobCard) {
      setErrors({ jobCard: "Job Card is required" });
      return;
    }
    if (!rows.length) {
      toasterrormsg("Please add at least one labour.");
      return;
    }

    setSaving(true);
    try {
      const response = await Post(
        "partsissue/labour/create",
        {
          jobCardId: Number(jobCard.id),
          financialYearId: Number(localStorage.getItem("financialYearId") || 0),
          createdBy: Number(localStorage.getItem("companyId") || 0),
          createdType: "Super Admin",
          labours: rows.map((r) => ({
            labourCodeId: Number(r.labourCodeId),
            qty: r.qty,
            rate: r.rate,
            taxPercent: r.taxPercent,
            amount: r.amount,
            total: r.total,
          })),
        },
        false,
      );
      if (response.data?.success) {
        toastsuccessmsg(response.data?.message || "Labour added successfully.");
        onSaved?.();
        handleClose();
      } else {
        toasterrormsg(response.data?.message || "Failed to save labour.");
      }
    } catch (error) {
      toasterrormsg("Something went wrong while saving labour.");
    } finally {
      setSaving(false);
    }
  };

  const entryAmount = num(qty) * num(rate);

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-100" onClose={handleClose}>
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
            <h3 className="text-lg font-semibold text-white">Add Labour</h3>
            <Button
              onClick={handleClose}
              variant="flat"
              isIcon
              className="size-6 rounded-full text-white"
            >
              <XMarkIcon className="size-4.5" />
            </Button>
          </div>

          <div className="hide-scrollbar grow space-y-5 overflow-y-auto px-4 py-4 sm:px-5">
            {/* Job Card + Labour select */}
            <div className="grid gap-4 sm:grid-cols-2">
              <Combobox
                data={jobCards}
                value={jobCard}
                onChange={handleJobCardChange}
                label="Job Card"
                placeholder="Select job card"
                displayField="label"
                error={errors.jobCard}
              />
              <Combobox
                data={labours}
                value={labour}
                onChange={handleLabourChange}
                label="Labour Code"
                placeholder="Select labour"
                displayField="labourCode"
                error={errors.labour}
              />
            </div>

            {/* Labour select hone ke baad inputs auto-fill */}
            {labour && (
              <div className="dark:border-dark-500 rounded-lg border border-gray-200 p-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    label="Labour Code"
                    value={labour.labourCode}
                    readOnly
                    disabled
                  />
                  <Input
                    label="HSN Code"
                    value={labour.hsnCode || "—"}
                    readOnly
                    disabled
                  />
                  <Input
                    label="Unit"
                    value={getOptionLabel(labourUnitOptions, labour.labourUnit)}
                    readOnly
                    disabled
                  />
                  <Input
                    label="Tax %"
                    value={`${labour.taxPercent}%`}
                    readOnly
                    disabled
                  />
                  <Input
                    label="Qty"
                    type="number"
                    min={0}
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    error={errors.qty}
                  />
                  <Input
                    label="Rate"
                    type="number"
                    min={0}
                    value={rate}
                    onChange={(e) => setRate(e.target.value)}
                    placeholder="Enter rate"
                    error={errors.rate}
                  />
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <p className="dark:text-dark-100 text-sm text-gray-600">
                    Amount:{" "}
                    <span className="font-semibold">
                      ₹{entryAmount.toFixed(2)}
                    </span>
                  </p>
                  <Button
                    type="button"
                    color="primary"
                    isIcon
                    onClick={handleAdd}
                    className="size-9 rounded-full"
                  >
                    <CheckIcon className="size-5" />
                  </Button>
                </div>
              </div>
            )}

            {/* Added labour table */}
            <div className="dark:border-dark-500 overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full text-left text-sm">
                <thead className="dark:bg-dark-600 bg-gray-100 text-xs uppercase">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Code</th>
                    <th className="px-3 py-2">Labour</th>
                    <th className="px-3 py-2">HSN</th>
                    <th className="px-3 py-2">Unit</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Rate</th>
                    <th className="px-3 py-2 text-right">Tax</th>
                    <th className="px-3 py-2 text-right">Total</th>
                    <th className="px-3 py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={10}
                        className="px-3 py-6 text-center text-gray-500"
                      >
                        No labour added yet.
                      </td>
                    </tr>
                  ) : (
                    rows.map((r, i) => (
                      <tr
                        key={r.labourCodeId}
                        className="dark:border-dark-500 border-t border-gray-200"
                      >
                        <td className="px-3 py-2">{i + 1}</td>
                        <td className="px-3 py-2">{r.labourCode}</td>
                        <td className="px-3 py-2">{r.labourName}</td>
                        <td className="px-3 py-2">{r.hsnCode || "—"}</td>
                        <td className="px-3 py-2">
                          {getOptionLabel(labourUnitOptions, r.labourUnit)}
                        </td>
                        <td className="px-3 py-2 text-right">{r.qty}</td>
                        <td className="px-3 py-2 text-right">
                          {r.rate.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 text-right">
                          {r.taxPercent}%
                        </td>
                        <td className="px-3 py-2 text-right">
                          {r.total.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemove(r.labourCodeId)}
                            className="text-red-500 hover:text-red-600"
                          >
                            <TrashIcon className="size-4.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {rows.length > 0 && (
                  <tfoot>
                    <tr className="dark:border-dark-500 border-t border-gray-200 font-semibold">
                      <td colSpan={8} className="px-3 py-2 text-right">
                        Grand Total
                      </td>
                      <td className="px-3 py-2 text-right">
                        ₹{grandTotal.toFixed(2)}
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>

          {/* Footer */}
          <div className="dark:border-dark-500 flex justify-end gap-3 border-t border-gray-200 px-4 py-4 sm:px-5">
            <Button type="button" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="button"
              color="primary"
              onClick={handleSubmit}
              disabled={saving}
            >
              {saving ? "Saving..." : "Submit"}
            </Button>
          </div>
        </TransitionChild>
      </Dialog>
    </Transition>
  );
}
