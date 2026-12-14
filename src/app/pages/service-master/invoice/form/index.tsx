import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { BuildingLibraryIcon } from "@heroicons/react/24/outline";

import { Page } from "@/components/shared/Page";
import { Button, Input } from "@/components/ui";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import { Listbox } from "@/components/shared/form/StyledListbox";
import { DatePicker } from "@/components/shared/form/Datepicker";
import { Get, Post, toasterrormsg, toastsuccessmsg } from "@/ApiHelper";
import { BankDetailsDrawer, BankDetails } from "../BankDetailsDrawer";

const LIST_PATH = "/service-master/invoice";

const TERMS_OPTIONS = [
  { id: "Cash", name: "Cash" },
  { id: "Credit", name: "Credit" },
  { id: "Bank", name: "Bank" },
];

const formatDateForApi = (date: Date) => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
};

const getToday = () => formatDateForApi(new Date());

const labelCls = "mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300";

export default function InvoiceCreatePage() {
  const navigate = useNavigate();

  const [jobCards, setJobCards] = useState<any[]>([]);
  const [parties, setParties] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // form state
  const [selectedJobCard, setSelectedJobCard] = useState<any>(null);
  const [invoiceDate, setInvoiceDate] = useState(getToday());
  const [terms, setTerms] = useState("Cash");
  const [selectedParty, setSelectedParty] = useState<any>(null);
  const [invoiceNo, setInvoiceNo] = useState("");
  const [narration, setNarration] = useState("");
  const [dueDate, setDueDate] = useState("");

  // cash / bank
  const [cashAccountOptions, setCashAccountOptions] = useState<any[]>([]);
  const [bankAccountOptions, setBankAccountOptions] = useState<any[]>([]);
  const [cashAccount, setCashAccount] = useState<any>(null);
  const [bankAccount, setBankAccount] = useState<any>(null);
  const [bankDetailsOpen, setBankDetailsOpen] = useState(false);
  const [bankDetails, setBankDetails] = useState<BankDetails>({
    paymentMode: "UPI",
    chequeNo: "",
    chequeDate: "",
    clearDate: "",
    narration: "",
  });
const GST_PCT = 18; // job card close me jo GST rate lagta hai wahi rakho
  // amounts (job card close se aayenge)
  const [labourAmount, setLabourAmount] = useState(0);
  const [partsAmount, setPartsAmount] = useState(0);
const [companyState, setCompanyState] = useState("");
const companyStateClean = companyState?.trim().toLowerCase() || "";
const partyStateClean = selectedParty?.stateName?.trim().toLowerCase() || "";

const isSameState =
  !!companyStateClean && !!partyStateClean && companyStateClean === partyStateClean;

const taxable = labourAmount + partsAmount;
const gstTotal = (taxable * GST_PCT) / 100;
const cgst = isSameState ? gstTotal / 2 : 0;
const sgst = isSameState ? gstTotal / 2 : 0;
const igst = isSameState ? 0 : gstTotal;
const totalAmount = taxable + gstTotal;
  /* ---------- 1. Closed Job Cards ---------- */
  useEffect(() => {
  (async () => {
    try {
      const companyDetailsId = localStorage.getItem("companyDetailsId");
      const res = await Get(
        "superadmin/company-details",
        { companyDetailsId },
        false,
      );
      if (res.data?.success) {
        setCompanyState(res.data.data?.state || "");
      }
    } catch {
      // ignore
    }
  })();
}, []);

useEffect(() => {
  (async () => {
    try {
      setLoading(true);
      const financialYearId = localStorage.getItem("financialYearId");
   const res = await Get("job-card/close/list", { financialYearId, excludeInvoiced: 1 }, false);
      if (res.data?.success) {
        const seen = new Set<number>();
        const list = (res.data.data || [])
          .map((j: any) => ({
            id: Number(j.jobCardId ?? j.id),
            jobCardNo: j.jobCardNo,
            customerName: j.customerName || "",
          }))
          .filter((j: any) => {
            if (seen.has(j.id)) return false; // ek job card ek hi baar
            seen.add(j.id);
            return true;
          });
        setJobCards(list);
      } else {
        toasterrormsg(res.data?.message || "Failed to load closed job cards");
      }
    } catch {
      toasterrormsg("Failed to load closed job cards");
    } finally {
      setLoading(false);
    }
  })();
}, []);

  /* ---------- 2. Parties (Customer + Sundry Debtors) ---------- */
  useEffect(() => {
    (async () => {
      try {
        const res = await Get("master/account/customer/list", {}, false);
        if (res.data?.success) {
          setParties(
            (res.data.data || []).map((a: any) => ({
              id: a.id,
              name: a.accountName,
              mobile: a.mobileNo,
              balance: Number(a.currentBalance) || 0,
              drOrCr: a.currentDrOrCr,
              stateName: a.stateName || "",
            })),
          );
        } else {
          toasterrormsg(res.data?.message || "Failed to load parties.");
        }
      } catch (err: any) {
        toasterrormsg(err?.response?.data?.message || "Failed to load parties.");
      }
    })();
  }, []);

  /* ---------- 3. Cash / Bank accounts ---------- */
  useEffect(() => {
    (async () => {
      try {
        const [cash, bank] = await Promise.all([
          Get("master/account/cash/list", {}, false),
          Get("master/account/bank/list", {}, false),
        ]);
        const map = (a: any) => ({
          id: a.id,
          name: a.accountName,
          balance: Number(a.currentBalance) || 0,
        });
        if (cash.data?.success)
          setCashAccountOptions((cash.data.data || []).map(map));
        if (bank.data?.success)
          setBankAccountOptions((bank.data.data || []).map(map));
      } catch {
        // ignore
      }
    })();
  }, []);

  /* ---------- 4. Invoice No ---------- */
  useEffect(() => {
    (async () => {
      try {
        const financialYearId = localStorage.getItem("financialYearId");
        const res = await Get("invoice/next-no", { financialYearId }, false);
        if (res.data?.success) {
          setInvoiceNo(res.data.data?.invoiceNo || "");
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  /* ---------- Job Card select -> amounts ---------- */
 const resetAmounts = () => {
  setLabourAmount(0);
  setPartsAmount(0);
};

const handleJobCardChange = async (jc: any) => {
  setSelectedJobCard(jc);
  if (!jc) {
    resetAmounts();
    return;
  }

  try {
    const res = await Get("jobcard-close/details", { jobCardId: jc.id }, false);
    if (res.data?.success) {
      const { labour = [] } = res.data.data || {};
      setLabourAmount(
        labour.reduce((s: number, l: any) => s + (Number(l.amount) || 0), 0),
      );
      setPartsAmount(0); // parts ka rate aane par yahan calculate hoga
    }
  } catch {
    toasterrormsg("Failed to load job card details");
  }
};

  /* ---------- Terms change ---------- */
  const handleTermsChange = (val: any) => {
    setTerms(val?.id || "Cash");
    setCashAccount(null);
    setBankAccount(null);
    setDueDate("");
  };

  /* ---------- Save ---------- */
  const handleSave = async () => {
    if (!selectedJobCard) {
      toasterrormsg("Please select a Job Card");
      return;
    }
    if (!selectedParty) {
      toasterrormsg("Please select Party");
      return;
    }
    if (terms === "Credit" && !dueDate) {
      toasterrormsg("Due Date is required for Credit terms");
      return;
    }
    if (terms === "Cash" && !cashAccount) {
      toasterrormsg("Please select a Cash Account");
      return;
    }
    if (terms === "Bank") {
      if (!bankAccount) {
        toasterrormsg("Please select a Bank Account");
        return;
      }
      if (!bankDetails.paymentMode) {
        toasterrormsg("Please add Bank Details (Payment Mode)");
        return;
      }
      if (
        bankDetails.paymentMode === "CHEQUE" &&
        (!bankDetails.chequeNo.trim() || !bankDetails.chequeDate.trim())
      ) {
        toasterrormsg("Cheque No and Cheque Date are required");
        return;
      }
    }

    setSaving(true);
    try {
      const financialYearId = localStorage.getItem("financialYearId");
      const isCheque = terms === "Bank" && bankDetails.paymentMode === "CHEQUE";

      const payload = {
        financialYearId,
        jobCardId: selectedJobCard.id,
        invoiceDate,
        terms,
        partyId: selectedParty.id,
        invoiceNo,
        narration,
        dueDate: terms === "Credit" ? dueDate : null,
        cashAccountId: terms === "Cash" ? cashAccount?.id : null,
        bankAccountId: terms === "Bank" ? bankAccount?.id : null,
        paymentMode: terms === "Bank" ? bankDetails.paymentMode : null,
        chequeNo: isCheque ? bankDetails.chequeNo : null,
        chequeDate: isCheque ? bankDetails.chequeDate : null,
        chequeClearDate: isCheque ? bankDetails.clearDate : null,
        bankNarration: terms === "Bank" ? bankDetails.narration : null,
        labourAmount,
        partsAmount,
        cgst,
        sgst,
        igst,
        totalAmount,
        createdBy: Number(localStorage.getItem("companyId") || 0),
        createdType: "Super Admin",
      };

      const res = await Post("invoice/create", payload, false);
      if (res.data?.success) {
        toastsuccessmsg("Invoice created successfully");
        navigate(LIST_PATH);
      } else {
        toasterrormsg(res.data?.message || "Failed to create invoice");
      }
    } catch (e: any) {
      toasterrormsg(e?.response?.data?.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page title="Create Invoice">
      <div className="transition-content w-full pb-5">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between px-5 pt-5 lg:px-6">
          <h1 className="text-primary border-primary border-b-4 pb-1 text-xl font-extrabold">
            Create Invoice
          </h1>
          <Link to={LIST_PATH}>
            <Button variant="outlined" color="primary">
              Back
            </Button>
          </Link>
        </div>

        <div className="mx-5 rounded-xl border border-gray-200 bg-white p-5 lg:mx-6 dark:border-gray-700 dark:bg-gray-800">
          {/* ROW 1: Job Card / Date / Terms / Invoice No */}
          <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Combobox
              data={jobCards}
              displayField="jobCardNo"
              value={selectedJobCard}
              onChange={handleJobCardChange}
              label="Select Job Card"
              placeholder={loading ? "Loading..." : "Select Closed Job Card"}
              searchFields={["jobCardNo", "customerName"]}
              disabled={loading}
            />

            <DatePicker
              label="Invoice Date"
              value={invoiceDate}
              onChange={(dates: Date[]) => {
                const d = dates?.[0];
                setInvoiceDate(d ? formatDateForApi(d) : "");
              }}
              placeholder="Select Date"
            />

            <Listbox
              data={TERMS_OPTIONS}
              value={TERMS_OPTIONS.find((t) => t.id === terms) || TERMS_OPTIONS[0]}
              onChange={handleTermsChange}
              label="Terms"
              displayField="name"
              placeholder="Terms"
            />

            <div>
              <label className={labelCls}>Invoice No</label>
              <Input
                value={invoiceNo}
                placeholder="Auto"
                disabled
                className="bg-gray-50 dark:bg-gray-700"
              />
            </div>
          </div>

          {/* ROW 2: Party / Cash-Bank-Due / Narration */}
          <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-2">
              <Combobox
                data={parties}
                displayField="name"
                value={selectedParty}
                onChange={setSelectedParty}
                label="Party Name"
                placeholder="Select Party"
                searchFields={["name", "mobile"]}
                renderItem={(item: any) => (
                  <div className="flex items-center justify-between gap-3">
                    <div className="truncate">
                      <span className="text-sm">{item.name}</span>
                      <span className="ml-2 text-sm font-medium">
                        ({item.mobile})
                      </span>
                    </div>
                    <span className="text-sm font-semibold">
                      ₹{item.balance?.toLocaleString() ?? "0"} {item.drOrCr}
                    </span>
                  </div>
                )}
              />
            </div>

            {terms === "Cash" && (
              <Combobox
                data={cashAccountOptions}
                displayField="name"
                value={cashAccount}
                onChange={setCashAccount}
                label="Cash Account"
                placeholder="Select Cash Account"
                searchFields={["name"]}
              />
            )}

            {terms === "Bank" && (
              <div>
                <label className={labelCls}>Bank Account</label>
                <div className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <Combobox
                      data={bankAccountOptions}
                      displayField="name"
                      value={bankAccount}
                      onChange={setBankAccount}
                      placeholder="Select Bank Account"
                      searchFields={["name"]}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setBankDetailsOpen(true)}
                    className="text-primary-600 flex h-9 w-9 flex-shrink-0 cursor-pointer items-center justify-center rounded-lg border border-gray-300 hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700"
                    title="Add Bank Details"
                  >
                    <BuildingLibraryIcon className="size-5" />
                  </button>
                </div>
              </div>
            )}

            {terms === "Credit" && (
              <DatePicker
                label="Due Date"
                value={dueDate}
                onChange={(dates: Date[]) => {
                  const d = dates?.[0];
                  setDueDate(d ? formatDateForApi(d) : "");
                }}
                placeholder="Select Date"
              />
            )}

            <div className="lg:col-span-4">
              <Input
                label="Narration"
                value={narration}
                onChange={(e) => setNarration(e.target.value)}
                placeholder="Enter narration"
              />
            </div>
          </div>

          {/* AMOUNTS */}
       <div className="mt-8 border-t border-dashed border-gray-300 pt-6 dark:border-gray-600">
  <h3 className="mb-4 text-sm font-bold tracking-wider text-gray-500 uppercase">
    Amount Summary
  </h3>

  <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
    <div>
      <label className="mb-1 block text-xs text-gray-500">Labour Amount</label>
      <Input value={labourAmount.toFixed(2)} disabled className="bg-gray-50 text-right" />
    </div>

    <div>
      <label className="mb-1 block text-xs text-gray-500">Parts Amount</label>
      <Input value={partsAmount.toFixed(2)} disabled className="bg-gray-50 text-right" />
    </div>

    {isSameState ? (
      <>
        <div>
          <label className="mb-1 block text-xs text-gray-500">
            CGST ({GST_PCT / 2}%)
          </label>
          <Input value={cgst.toFixed(2)} disabled className="bg-gray-50 text-right" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-500">
            SGST ({GST_PCT / 2}%)
          </label>
          <Input value={sgst.toFixed(2)} disabled className="bg-gray-50 text-right" />
        </div>
      </>
    ) : (
      <div>
        <label className="mb-1 block text-xs text-gray-500">
          IGST ({GST_PCT}%)
        </label>
        <Input value={igst.toFixed(2)} disabled className="bg-gray-50 text-right" />
      </div>
    )}

    <div className="col-span-2 md:col-span-3 lg:col-span-2">
      <label className="text-primary-600 mb-1 block text-xs font-semibold">
        Total Amount
      </label>
      <Input
        value={totalAmount.toFixed(2)}
        disabled
        className="bg-primary/5 text-primary-700 text-right font-bold"
      />
    </div>
  </div>
</div>

          {/* ACTIONS */}
          <div className="mt-8 flex justify-end gap-3">
            <Button variant="outlined" onClick={() => navigate(LIST_PATH)}>
              Cancel
            </Button>
            <Button color="primary" onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : "Save Invoice"}
            </Button>
          </div>
        </div>
      </div>

      <BankDetailsDrawer
        open={bankDetailsOpen}
        onClose={() => setBankDetailsOpen(false)}
        bankDetails={bankDetails}
        setBankDetails={setBankDetails}
      />
    </Page>
  );
}