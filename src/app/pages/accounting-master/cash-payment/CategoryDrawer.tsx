import {
  Dialog,
  DialogPanel,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/solid";
import { Controller, useForm } from "react-hook-form";
import { Fragment, useEffect, useState } from "react";

import { Listbox } from "@/components/shared/form/StyledListbox";
import { Button, Input, Radio, Textarea } from "@/components/ui";
import { CashPayment } from "../shared/types";
import { DatePicker } from "@/components/shared/form/Datepicker";
import {
  AccountListbox,
  AccountOption,
} from "@/components/shared/form/AccountListbox";
import { Get, Post, toastsuccessmsg, toasterrormsg } from "@/ApiHelper";
import { PaymentProofDropzone } from "../shared/PaymentProofDropzone";
import { Combobox } from "@/components/shared/form/StyledCombobox";
interface CashPaymentDrawerProps {
  isOpen: boolean;
  close: () => void;
  onSaved: () => void;
}

const paymentApi = {
  nextVoucherNo: (financialYearId: string) =>
    Get(
      "payment/next-voucher-no",
      { financialYearId, voucherType: "CASH PAYMENT" },
      false,
    ),
  create: (payload: Record<string, any>) =>
    Post("payment/cash/create", payload, true),
};

const accountApi = {
  cashList: () => Get("master/account/cash/list", {}, false),
  oppList: () => Get("master/account/opposite/list", {}, false),
};
const purchaseApi = {
  pendingList: () => Get("purchase/pending-list", {}, false), // apne route ke hisaab se
};
type PaymentModeType = "manual" | "purchase" | "bom";

type CashPaymentForm = Omit<CashPayment, "id" | "paymentMode" | "createdAt"> & {
  paymentMode: PaymentModeType;
  purchaseId: string;
};
// 👇 Complete empty defaults — ye hamesha yahi ek jagah se reset hoga, partial object kahin bhi nahi
const emptyDefaults: CashPaymentForm = {
  paymentMode: "manual",
  purchaseId: "",
  cashAccount: "",
  voucherNo: "",
  date: "",
  oppAccount: "",
  amount: "",
  narration: "",
};

export function CashPaymentDrawer({
  isOpen,
  close,
  onSaved,
}: CashPaymentDrawerProps) {
  const [submitting, setSubmitting] = useState(false);
  const [cashAccountOptions, setCashAccountOptions] = useState<
    { id: string; label: string }[]
  >([]);
  const [oppAccountOptions, setOppAccountOptions] = useState<AccountOption[]>(
    [],
  );
  const [paymentProof, setPaymentProof] = useState<File | null>(null);
  const {
    register,
    handleSubmit,
    control,
    watch,
    reset,
    setValue,
    formState: { errors },
  } = useForm<CashPaymentForm>({
    defaultValues: emptyDefaults,
  });
  const [purchaseOptions, setPurchaseOptions] = useState<any[]>([]);
  const paymentMode = watch("paymentMode");

  // Drawer open hote hi: SABSE PEHLE form ko fully reset karo, phir data fetch karo
  useEffect(() => {
    if (!isOpen) return;

    reset(emptyDefaults); // 👈 purana data (amount/narration/accounts) turant saaf
    setCashAccountOptions([]); // dropdown options bhi reset — purani list flash na ho
    setOppAccountOptions([]);
    setPurchaseOptions([]);
    setPaymentProof(null);
    (async () => {
      try {
        const financialYearId = localStorage.getItem("financialYearId") || "";

        const [cashRes, oppRes, voucherRes] = await Promise.all([
          accountApi.cashList(),
          accountApi.oppList(),
          paymentApi.nextVoucherNo(financialYearId),
        ]);

        const cashList = cashRes?.data?.data || [];
        setCashAccountOptions(
          cashList.map((a: any) => ({
            id: String(a.id),
            label: a.accountName,
          })),
        );

        const oppList = oppRes?.data?.data || [];
        setOppAccountOptions(
          oppList.map((a: any) => ({
            id: String(a.id),
            name: a.accountName,
            number: a.mobileNo || "",
            balance: Number(a.currentBalance || 0),
          })),
        );

        const voucherNo = voucherRes?.data?.data?.voucherNo || "";
        setValue("voucherNo", voucherNo);
        setValue("date", new Date().toISOString().slice(0, 10));
      } catch (err) {
        toasterrormsg("Failed to load form data");
      }
    })();
  }, [isOpen, reset, setValue]);
  useEffect(() => {
    if (!isOpen || paymentMode !== "purchase") return;
    (async () => {
      try {
        const res = await purchaseApi.pendingList();
        setPurchaseOptions(
          (res?.data?.data || []).map((p: any) => ({
            id: String(p.purchaseId),
            value: String(p.purchaseId),
            label: String(p.billNo),
            party: p.supplierName,
            pending: `₹${Number(p.pendingAmount).toLocaleString("en-IN")}`,
            accountId: String(p.accountId),
            pendingAmount: p.pendingAmount,
          })),
        );
      } catch {
        toasterrormsg("Failed to load pending purchases");
      }
    })();
  }, [isOpen, paymentMode]);
  const handleClose = () => {
    reset(emptyDefaults); // 👈 yaha bhi complete object se reset
    close();
  };

  const onSubmit = async (data: any) => {
    if (data.paymentMode === "bom") {
      toasterrormsg("BOM payment is not available yet.");
      return;
    }

    try {
      setSubmitting(true);
      const financialYearId = localStorage.getItem("financialYearId");
      const companyId = localStorage.getItem("companyId");

      // File upload hai, isliye JSON ki jagah FormData
      const formData = new FormData();
      formData.append("cashAccountId", String(Number(data.cashAccount)));
      formData.append("voucherNo", data.voucherNo);
      formData.append("date", data.date);
      formData.append("oppAccountId", String(Number(data.oppAccount)));
      formData.append("amount", String(Number(data.amount)));
      formData.append("narration", data.narration || "");
      formData.append("createdType", "Super Admin");

      if (financialYearId) formData.append("financialYearId", financialYearId);
      if (companyId) formData.append("createdBy", companyId);

      // undefined/null FormData me "undefined"/"null" string ban jata hai, isliye sirf value ho tab append karo
      if (data.paymentMode === "purchase" && data.purchaseId) {
        formData.append("purchaseId", String(Number(data.purchaseId)));
      }
      if (paymentProof) {
        formData.append("paymentProof", paymentProof);
      }

      const res = await paymentApi.create(formData);

      if (res?.data?.status === 400 || res?.data?.success === false) {
        toasterrormsg(res?.data?.message || "Something went wrong.");
        return;
      }

      toastsuccessmsg(res?.data?.message || "Cash payment saved successfully");
      onSaved();
      handleClose(); // save ke baad fully reset hoke close hoga
    } catch (err: any) {
      toasterrormsg(
        err?.response?.data?.message ||
          "Something went wrong. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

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
          className="dark:bg-dark-700 fixed top-0 right-0 flex h-full w-full transform-gpu flex-col bg-white transition-transform duration-200 lg:max-w-[50%]"
        >
          <div className="dark:border-dark-500 bg-primary-600 flex items-center justify-between border-b border-gray-200 px-4 py-4 sm:px-5">
            <h3 className="text-lg font-semibold text-white">
              Add Cash Payment
            </h3>
            <Button
              onClick={handleClose}
              variant="flat"
              isIcon
              className="size-6 rounded-full text-white"
            >
              <XMarkIcon className="size-4.5" />
            </Button>
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex grow flex-col overflow-hidden"
          >
            <div className="hide-scrollbar grow space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
              <Controller
                control={control}
                name="paymentMode"
                render={({ field }) => (
                  <div className="flex items-center gap-6 py-2">
                    <label className="dark:text-dark-100 flex cursor-pointer items-center gap-2 text-sm font-medium text-gray-700">
                      <Radio
                        checked={field.value === "manual"}
                        onChange={() => {
                          field.onChange("manual");
                          setValue("purchaseId", "");
                          setValue("oppAccount", "");
                          setValue("amount", "");
                          setPurchaseOptions([]);
                        }}
                      />
                      Manual
                    </label>
                    <label className="dark:text-dark-100 flex cursor-pointer items-center gap-2 text-sm font-medium text-gray-700">
                      <Radio
                        checked={field.value === "purchase"}
                        onChange={() => {
                          field.onChange("purchase");
                          setValue("purchaseId", "");
                          setValue("oppAccount", "");
                          setValue("amount", "");
                        }}
                      />
                      Purchase
                    </label>
                    <label className="flex cursor-not-allowed items-center gap-2 text-sm font-medium text-gray-400">
                      <Radio
                        checked={field.value === "bom"}
                        disabled
                        onChange={() => field.onChange("bom")}
                      />
                      BOM (Coming Soon)
                    </label>
                  </div>
                )}
              />
          {paymentMode === "purchase" && (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
    <Controller
      control={control}
      name="purchaseId"
      rules={{
        validate: (v) =>
          paymentMode !== "purchase" || !!v || "Purchase bill is required",
      }}
      render={({ field: { value, onChange } }) => (
        <Combobox
          data={purchaseOptions}
          displayField="label"
          searchFields={["label"]}
          value={purchaseOptions.find((p) => p.id === value) || null}
          onChange={(item: any) => {
            onChange(item?.id || "");
            setValue("oppAccount", item?.accountId || "", {
              shouldValidate: !!item,
            }); // party auto select
            setValue("amount", item ? String(item.pendingAmount) : "", {
              shouldValidate: !!item,
            }); // pending amount auto
          }}
          label="Purchase Bill No"
          placeholder="Search Purchase Bill..."
          error={errors.purchaseId?.message as string}
        />
      )}
    />
  </div>
)}
              <div className="border-primary my-8 border-t-3 border-dotted" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Controller
                  control={control}
                  name="cashAccount"
                  rules={{ required: "Cash account is required" }}
                  render={({ field: { value, onChange, ...rest } }) => (
                    <Listbox
                      data={cashAccountOptions}
                      value={
                        cashAccountOptions.find((item) => item.id === value) ||
                        null
                      }
                      onChange={(item) => onChange(item.id)}
                      label="Cash Account"
                      placeholder="Select Cash Account"
                      displayField="label"
                      error={errors.cashAccount?.message as string}
                      {...rest}
                    />
                  )}
                />

                <Input
                  {...register("voucherNo", {
                    required: "Voucher no is required",
                  })}
                  label="Voucher No."
                  placeholder="Auto generated"
                  readOnly
                  error={errors.voucherNo?.message as string}
                />

                <Controller
                  control={control}
                  name="date"
                  rules={{ required: "Date is required" }}
                  render={({ field: { value, onChange } }) => (
                    <DatePicker
                      label="Date"
                      value={value}
                      onChange={(dates: Date[]) => {
                        const picked = dates?.[0];
                        if (!picked) return onChange("");
                        const yyyy = picked.getFullYear();
                        const mm = String(picked.getMonth() + 1).padStart(
                          2,
                          "0",
                        );
                        const dd = String(picked.getDate()).padStart(2, "0");
                        onChange(`${yyyy}-${mm}-${dd}`);
                      }}
                      placeholder="Choose date..."
                      error={errors.date?.message as string}
                    />
                  )}
                />
              </div>

              <div className="border-primary my-8 border-t-3 border-dotted" />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <Controller
                    control={control}
                    name="oppAccount"
                    rules={{ required: "Opp account is required" }}
                    render={({ field: { value, onChange } }) => (
                      <AccountListbox
                        data={oppAccountOptions}
                        value={oppAccountOptions.find(
                          (item) => item.id === value,
                        )}
                        onChange={(item: AccountOption) => onChange(item.id)}
                        label="Opp. Account"
                        placeholder="Select Opp. Account"
                        disabled={paymentMode === "purchase"}
                        error={errors.oppAccount?.message as string}
                      />
                    )}
                  />
                </div>

                <Input
                  {...register("amount", { required: "Amount is required" })}
                  label="Amount"
                  placeholder="Amount"
                  type="number"
                  error={errors.amount?.message as string}
                />
              </div>

              <Textarea
                {...register("narration")}
                rows={5}
                label="Narration"
                placeholder="Enter Narration"
                error={errors.narration?.message as string}
              />
              <div className="border-primary my-8 border-t-3 border-dotted" />
              <PaymentProofDropzone
                file={paymentProof}
                onChange={(file) => setPaymentProof(file)}
              />
            </div>

            <div className="dark:border-dark-500 flex justify-end gap-3 border-t border-gray-200 px-4 py-4 sm:px-5">
              <Button type="button" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                color="primary"
                disabled={submitting || paymentMode === "bom"}
              >
                {submitting ? "Saving..." : "Add Cash Payment"}
              </Button>
            </div>
          </form>
        </TransitionChild>
      </Dialog>
    </Transition>
  );
}
