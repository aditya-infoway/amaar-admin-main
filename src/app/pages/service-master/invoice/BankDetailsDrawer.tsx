import { useState } from "react";
import { XMarkIcon, CheckIcon } from "@heroicons/react/20/solid";
import { Button, Input } from "@/components/ui";
import { DatePicker } from "@/components/shared/form/Datepicker";

export interface BankDetails {
  paymentMode: string;
  chequeNo: string;
  chequeDate: string;
  clearDate: string;
  narration: string;
}

const PAYMENT_MODES = ["UPI", "NEFT", "RTGS", "IMPS", "CHEQUE", "CARD"];

const fmt = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export function BankDetailsDrawer({
  open,
  onClose,
  bankDetails,
  setBankDetails,
}: {
  open: boolean;
  onClose: () => void;
  bankDetails: BankDetails;
  setBankDetails: React.Dispatch<React.SetStateAction<BankDetails>>;
}) {
  const [touched, setTouched] = useState(false);
  const sf = (k: keyof BankDetails, v: string) =>
    setBankDetails((b) => ({ ...b, [k]: v }));

  const handleSave = () => {
    setTouched(true);
    if (!bankDetails.paymentMode) return;
    if (
      bankDetails.paymentMode === "CHEQUE" &&
      (!bankDetails.chequeNo.trim() || !bankDetails.chequeDate.trim())
    )
      return;
    setTouched(false);
    onClose();
  };

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-[99] bg-black/40" onClick={onClose} />
      )}
      <div
        className={
          "fixed top-0 right-0 z-[100] flex h-full w-full flex-col bg-white shadow-2xl transition-transform duration-300 lg:w-[50%] dark:bg-gray-800 " +
          (open ? "translate-x-0" : "translate-x-full")
        }
      >
        <div className="bg-primary-600 flex items-center justify-between px-5 py-4 text-white">
          <h3 className="text-base font-bold">Bank Details</h3>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <XMarkIcon className="size-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div>
            <label className="mb-1 block text-sm text-gray-700">
              Payment Mode <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_MODES.map((mode) => (
                <label
                  key={mode}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-600"
                >
                  <input
                    type="radio"
                    name="paymentMode"
                    checked={bankDetails.paymentMode === mode}
                    onChange={() => sf("paymentMode", mode)}
                  />
                  {mode}
                </label>
              ))}
            </div>
            {touched && !bankDetails.paymentMode && (
              <p className="mt-1 text-xs text-red-500">
                Please select a payment mode.
              </p>
            )}
          </div>

          {bankDetails.paymentMode === "CHEQUE" && (
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Cheque No *"
                placeholder="Cheque No"
                value={bankDetails.chequeNo}
                onChange={(e: any) => sf("chequeNo", e.target.value)}
              />
              <DatePicker
                label="Cheque Date *"
                value={bankDetails.chequeDate}
                onChange={(d: Date[]) => sf("chequeDate", d?.[0] ? fmt(d[0]) : "")}
                placeholder="Select Date"
              />
              <div className="col-span-2">
                <DatePicker
                  label="Clear Date"
                  value={bankDetails.clearDate}
                  onChange={(d: Date[]) => sf("clearDate", d?.[0] ? fmt(d[0]) : "")}
                  placeholder="Select Date"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm text-gray-700">Narration</label>
            <textarea
              rows={3}
              value={bankDetails.narration}
              onChange={(e) => sf("narration", e.target.value)}
              className="w-full resize-none rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none dark:border-gray-600 dark:bg-gray-800"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-gray-100 bg-gray-50 px-5 py-4 dark:border-gray-700 dark:bg-gray-900">
          <Button variant="outlined" color="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button color="primary" onClick={handleSave} className="gap-2">
            <CheckIcon className="size-4" /> Save Bank Details
          </Button>
        </div>
      </div>
    </>
  );
}