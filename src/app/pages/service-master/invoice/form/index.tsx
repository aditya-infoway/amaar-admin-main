import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";


import { Page } from "@/components/shared/Page";
import { Button, Input } from "@/components/ui";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import { Listbox } from "@/components/shared/form/StyledListbox";
import { DatePicker } from "@/components/shared/form/Datepicker";
import { Get, Post, toasterrormsg, toastsuccessmsg } from "@/ApiHelper";
import { BankDetailsDrawer, BankDetails } from "../BankDetailsDrawer";
import {
  BuildingLibraryIcon,
  CheckIcon,
  PencilSquareIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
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

const labelCls =
  "mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300";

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
const [itemOptions, setItemOptions] = useState<any[]>([]);
const [newItem, setNewItem] = useState<any>(null);
const [newQty, setNewQty] = useState("1");
const [newRate, setNewRate] = useState("");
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

  // amounts (job card close se aayenge)
  const [labourAmount, setLabourAmount] = useState(0);
  const [labourTax, setLabourTax] = useState(0);
const [partsRows, setPartsRows] = useState<any[]>([]);
const availableItems = itemOptions.filter(
  (o) => !partsRows.some((r) => r.itemId === o.id),
);
const [labourRows, setLabourRows] = useState<any[]>([]);
const partsAmount = partsRows.reduce(
  (s, r) => s + (Number(r.qty) || 0) * (Number(r.rate) || 0),
  0,
);
  const [companyState, setCompanyState] = useState("");
  const companyStateClean = companyState?.trim().toLowerCase() || "";
  const partyStateClean = selectedParty?.stateName?.trim().toLowerCase() || "";

  const isSameState =
    !!companyStateClean &&
    !!partyStateClean &&
    companyStateClean === partyStateClean;
const partsTax = partsRows.reduce(
  (s, r) =>
    s +
    ((Number(r.qty) || 0) * (Number(r.rate) || 0) * (Number(r.taxPct) || 0)) / 100,
  0,
);
const taxable = labourAmount + partsAmount;        // labour + parts
const gstTotal = labourTax + partsTax;             // dono ka tax
const partySelected = !!selectedParty;
const cgst = partySelected && isSameState ? gstTotal / 2 : 0;
const sgst = partySelected && isSameState ? gstTotal / 2 : 0;
const igst = partySelected && !isSameState ? gstTotal : 0;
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
        const res = await Get(
          "job-card/close/list",
          { financialYearId, excludeInvoiced: 1 },
          false,
        );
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
        toasterrormsg(
          err?.response?.data?.message || "Failed to load parties.",
        );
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
  setLabourTax(0);
  setLabourRows([]);
  setPartsRows([]);
  setItemOptions([]);
  setNewItem(null);
  setNewQty("1");
  setNewRate("");
};

   const handleJobCardChange = async (jc: any) => {
    setSelectedJobCard(jc);
    resetAmounts(); // purane job card ka data turant clear
    if (!jc) return;

    try {
      const [res, netRes] = await Promise.all([
        Get("jobcard-close/details", { jobCardId: jc.id, _t: Date.now() }, false),
        Get("job-card/close-details", { jobCardId: jc.id, _t: Date.now() }, false),
      ]);

      if (!res.data?.success || !netRes.data?.success) {
        toasterrormsg("Failed to load job card details");
        return;
      }

      const { labour = [], parts = [] } = res.data.data || {};

      // itemId -> net qty (issued - returned)
      const netById = new Map<number, number>(
        (netRes.data.data?.parts || []).map((p: any) => [
          Number(p.itemId),
          Number(p.netQty) || 0,
        ]),
      );

      setLabourRows(labour);
      setLabourAmount(
        labour.reduce(
          (s: number, l: any) => s + (Number(l.taxable ?? l.amount) || 0),
          0,
        ),
      );
      setLabourTax(
        labour.reduce((s: number, l: any) => s + (Number(l.taxAmount) || 0), 0),
      );

      // dropdown me sirf wo items jinki net qty 0 se zyada hai
      setItemOptions(
        parts
          .map((p: any) => ({
            id: Number(p.itemId),
            itemCode: p.itemCode,
            itemName: p.itemName,
            label: `${p.itemCode} - ${p.itemName}`,
            hsnCode: p.hsnCode || "",
            unit: p.unit || "",
            taxPct: Number(p.taxPct) || 0,
            issuedQty: netById.get(Number(p.itemId)) || 0, // yahan NET qty hai
          }))
          .filter((p: any) => p.issuedQty > 0),
      );
    } catch {
      toasterrormsg("Failed to load job card details");
    }
  };
const handleAddItem = () => {
  if (!newItem) return toasterrormsg("Please select an item");
  if (!(Number(newQty) > 0)) return toasterrormsg("Enter qty greater than 0");
  if (Number(newQty) > Number(newItem.issuedQty))
    return toasterrormsg(`Qty cannot be more than issued qty (${newItem.issuedQty})`);
  if (!(Number(newRate) > 0)) return toasterrormsg("Enter rate greater than 0");
  if (partsRows.some((r) => r.itemId === newItem.id))
    return toasterrormsg("This item is already added");

  setPartsRows((prev) => [
    ...prev,
    {
      itemId: newItem.id,
      itemCode: newItem.itemCode,
      itemName: newItem.itemName,
      hsnCode: newItem.hsnCode,
      unit: newItem.unit,
      taxPct: newItem.taxPct,
      qty: Number(newQty),
      rate: Number(newRate),
    },
  ]);
  setNewItem(null);
  setNewQty("1");
  setNewRate("");
};

const removeItem = (itemId: number) =>
  setPartsRows((prev) => prev.filter((r) => r.itemId !== itemId));
  /* ---------- Terms change ---------- */
  const handleTermsChange = (val: any) => {
    setTerms(val?.id || "Cash");
    setCashAccount(null);
    setBankAccount(null);
    setDueDate("");
  };
const editItem = (itemId: number) => {
  const row = partsRows.find((r) => r.itemId === itemId);
  if (!row) return;
  const opt = itemOptions.find((o) => o.id === itemId);
  setPartsRows((prev) => prev.filter((r) => r.itemId !== itemId));
  setNewItem(
    opt ?? {
      id: row.itemId,
      itemCode: row.itemCode,
      itemName: row.itemName,
      label: `${row.itemCode} - ${row.itemName}`,
      hsnCode: row.hsnCode,
      unit: row.unit,
      taxPct: row.taxPct,
      issuedQty: row.qty,
    },
  );
  setNewQty(String(row.qty));
  setNewRate(String(row.rate));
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
    if (partsRows.some((r) => !(Number(r.rate) > 0))) {
  toasterrormsg("Please enter rate (greater than 0) for all parts");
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
          parts: partsRows.map((r) => ({
  itemId: r.itemId,
  qty: Number(r.qty),
  rate: Number(r.rate),
})),
      partsRates: partsRows.map((r) => ({ itemId: r.itemId, rate: Number(r.rate) })),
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
              value={
                TERMS_OPTIONS.find((t) => t.id === terms) || TERMS_OPTIONS[0]
              }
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
<div className="mb-6">
  <h3 className="mb-3 text-sm font-bold tracking-wider text-gray-500 uppercase">
    Parts
  </h3>

<div className="mb-4 flex flex-wrap items-end gap-3">
  <div className="min-w-[240px] flex-1">
    <Combobox
   data={availableItems}
      displayField="label"
      value={newItem}
      onChange={(item: any) => {
        setNewItem(item);
        setNewRate("");
        setNewQty(item ? String(item.issuedQty) : "1");
      }}
      label="Select Item"
      placeholder={selectedJobCard ? "Search issued item" : "Select job card first"}
      searchFields={["itemCode", "itemName"]}
      disabled={!selectedJobCard}
    />
  </div>

  <div className="w-32">
    <Input label="HSN" value={newItem?.hsnCode || ""} disabled className="bg-gray-50" />
  </div>

  <div className="w-24">
    <Input label="Unit" value={newItem?.unit || ""} disabled className="bg-gray-50" />
  </div>

  <div className="w-20">
    <Input
      label="Tax %"
      value={newItem ? `${newItem.taxPct}%` : ""}
      disabled
      className="bg-gray-50 text-center"
    />
  </div>

  <div className="w-20">
    <Input
      label="Qty"
      type="number"
      min="0"
      step="any"
      value={newQty}
      className="text-right"
      onChange={(e) => setNewQty(e.target.value)}
    />
  </div>

  <div className="w-32">
    <Input
      label="Rate"
      type="number"
      min="0"
      step="any"
      value={newRate}
      placeholder="0.00"
      className="text-right"
      onChange={(e) => setNewRate(e.target.value)}
    />
  </div>

  <Button
    type="button"
    color="primary"
    onClick={handleAddItem}
    title="Add item"
    className="h-10 w-10 shrink-0 p-0"
  >
    <CheckIcon className="size-5" />
  </Button>
</div>

  {partsRows.length > 0 && (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] border-collapse text-sm [&_td]:border [&_td]:border-gray-200 [&_td]:px-3 [&_td]:py-2 [&_th]:border [&_th]:border-gray-200 [&_th]:px-3 [&_th]:py-2">
        <thead>
          <tr className="bg-gray-100 text-left dark:bg-gray-700">
            {["Item Code", "Item Name", "HSN", "Unit", "Qty", "Rate", "Tax %", "Amount", ""].map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {partsRows.map((r) => (
            <tr key={r.itemId}>
              <td>{r.itemCode}</td>
              <td>{r.itemName}</td>
              <td>{r.hsnCode}</td>
              <td>{r.unit}</td>
              <td className="text-right">{r.qty}</td>
              <td className="text-right">{Number(r.rate).toFixed(2)}</td>
              <td className="text-right">{r.taxPct ? `${r.taxPct}%` : "-"}</td>
              <td className="text-right">{(r.qty * r.rate).toFixed(2)}</td>
             <td className="text-center">
  <div className="flex items-center justify-center gap-3">
    <button
      type="button"
      onClick={() => editItem(r.itemId)}
      title="Edit"
      className="text-primary-600"
    >
      <PencilSquareIcon className="size-4" />
    </button>
    <button
      type="button"
      onClick={() => removeItem(r.itemId)}
      title="Delete"
      className="text-red-600"
    >
      <TrashIcon className="size-4" />
    </button>
  </div>
</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )}
</div>
{labourRows.length > 0 && (
  <div className="mb-6 overflow-x-auto">
    <h3 className="mb-3 text-sm font-bold text-gray-500 uppercase">Labour</h3>
    <table className="w-full min-w-[700px] border-collapse text-sm [&_td]:border [&_td]:border-gray-200 [&_td]:px-3 [&_td]:py-2 [&_th]:border [&_th]:border-gray-200 [&_th]:px-3 [&_th]:py-2">
      <thead>
        <tr className="bg-gray-100 text-left dark:bg-gray-700">
          {["Labour Code", "Labour Name", "Amount", "Tax %", "Tax Amt", "Total"].map((h) => (
            <th key={h}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {labourRows.map((l) => (
          <tr key={l.id}>
            <td>{l.labourCode}</td>
            <td>{l.labourName}</td>
            <td className="text-right">{Number(l.taxable).toFixed(2)}</td>
            <td className="text-right">
              {l.taxAmount > 0 ? `${Number(((l.taxAmount / l.taxable) * 100).toFixed(2))}%` : "-"}
            </td>
            <td className="text-right">{Number(l.taxAmount).toFixed(2)}</td>
            <td className="text-right">{Number(l.amount).toFixed(2)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)}
          {/* AMOUNTS */}
       {/* AMOUNTS */}
<div className="mt-8 border-t border-dashed border-gray-300 pt-6 dark:border-gray-600">
  <h3 className="mb-4 text-sm font-bold tracking-wider text-gray-500 uppercase">
    Amount Summary
  </h3>

  {/* Row 1: amount + apna apna tax */}
  <div className="mb-4 grid grid-cols-2 gap-4 md:grid-cols-4">
    {[
      ["Labour Amount", labourAmount],
      ["Labour Tax", labourTax],
      ["Parts Amount", partsAmount],
      ["Parts Tax", partsTax],
    ].map(([label, val]) => (
      <div key={label as string}>
        <label className="mb-1 block text-xs text-gray-500">{label}</label>
        <Input value={Number(val).toFixed(2)} disabled className="bg-gray-50 text-right" />
      </div>
    ))}
  </div>

  {/* Row 2: dono ka total, phir GST split */}
  <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
    <div>
      <label className="mb-1 block text-xs text-gray-500">Taxable (Labour + Parts)</label>
      <Input value={taxable.toFixed(2)} disabled className="bg-gray-50 text-right" />
    </div>

    <div>
      <label className="mb-1 block text-xs text-gray-500">Total Tax</label>
      <Input value={gstTotal.toFixed(2)} disabled className="bg-gray-50 text-right" />
    </div>

    {partySelected && isSameState && (
      <>
        <div>
          <label className="mb-1 block text-xs text-gray-500">CGST</label>
          <Input value={cgst.toFixed(2)} disabled className="bg-gray-50 text-right" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-500">SGST</label>
          <Input value={sgst.toFixed(2)} disabled className="bg-gray-50 text-right" />
        </div>
      </>
    )}

    {partySelected && !isSameState && (
      <div>
        <label className="mb-1 block text-xs text-gray-500">IGST</label>
        <Input value={igst.toFixed(2)} disabled className="bg-gray-50 text-right" />
      </div>
    )}

    <div className="col-span-2 md:col-span-3 lg:col-span-2">
      <label className="text-primary-600 mb-1 block text-xs font-semibold">Total Amount</label>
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
