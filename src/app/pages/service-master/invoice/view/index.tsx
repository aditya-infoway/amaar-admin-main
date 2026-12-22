import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { Page } from "@/components/shared/Page";
import { Button, Input } from "@/components/ui";
import { Get, toasterrormsg } from "@/ApiHelper";

const LIST_PATH = "/service-master/invoice";

const labelCls =
  "mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300";
const roCls = "bg-gray-50 dark:bg-gray-700";
const amtCls = "bg-gray-50 text-right dark:bg-gray-700";

const fmt = (n: any) => (Number(n) || 0).toFixed(2);

const fmtDate = (d: any) => {
  if (!d) return "";
  const x = new Date(d);
  if (isNaN(x.getTime())) return String(d);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(x.getDate())}/${p(x.getMonth() + 1)}/${x.getFullYear()}`;
};

function Field({ label, value }: { label: string; value: any }) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      <Input value={value ?? ""} readOnly disabled className={roCls} />
    </div>
  );
}

export default function InvoiceViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [inv, setInv] = useState<any>(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        // NOTE: apne backend ka getInvoiceById wala route yahan rakho
        const res = await Get(`invoice/${id}`, {}, false);
        if (res.data?.success) {
          setInv(res.data.data);
        } else {
          toasterrormsg(res.data?.message || "Invoice not found");
          navigate(LIST_PATH);
        }
      } catch (e: any) {
        toasterrormsg(e?.response?.data?.message || "Failed to load invoice");
        navigate(LIST_PATH);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const isIgst = Number(inv?.igstAmount) > 0;
  const gstPct = Number(inv?.gstPct) || 18;

  return (
    <Page title="View Invoice">
      <div className="transition-content w-full pb-5">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between px-5 pt-5 lg:px-6">
          <h1 className="text-primary border-primary border-b-4 pb-1 text-xl font-extrabold">
            View Invoice
          </h1>
          <Link to={LIST_PATH}>
            <Button variant="outlined" color="primary">
              Back
            </Button>
          </Link>
        </div>

        <div className="mx-5 rounded-xl border border-gray-200 bg-white p-5 lg:mx-6 dark:border-gray-700 dark:bg-gray-800">
          {loading || !inv ? (
            <div className="py-10 text-center text-sm text-gray-500">
              Loading...
            </div>
          ) : (
            <>
              {/* ROW 1 */}
              <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Field label="Job Card No" value={inv.jobCardNo} />
                <Field label="Invoice Date" value={fmtDate(inv.invoiceDate)} />
                <Field label="Terms" value={inv.terms} />
                <Field label="Invoice No" value={inv.invoiceNo} />
              </div>

              {/* ROW 2 */}
              <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div className="lg:col-span-2">
                  <Field
                    label="Party Name"
                    value={
                      inv.partyMobile
                        ? `${inv.partyName} (${inv.partyMobile})`
                        : inv.partyName
                    }
                  />
                </div>

                {inv.terms === "Cash" && (
                  <Field label="Cash Account" value={inv.receiveAccountName} />
                )}

                {inv.terms === "Bank" && (
                  <>
                    <Field
                      label="Bank Account"
                      value={inv.receiveAccountName}
                    />
                    <Field label="Payment Mode" value={inv.paymentMode} />
                    {inv.paymentMode === "CHEQUE" && (
                      <>
                        <Field label="Cheque No" value={inv.chequeNo} />
                        <Field
                          label="Cheque Date"
                          value={fmtDate(inv.chequeDate)}
                        />
                        <Field
                          label="Cheque Clear Date"
                          value={fmtDate(inv.chequeClearDate)}
                        />
                      </>
                    )}
                    {inv.bankNarration ? (
                      <div className="lg:col-span-2">
                        <Field
                          label="Bank Narration"
                          value={inv.bankNarration}
                        />
                      </div>
                    ) : null}
                  </>
                )}

                {inv.terms === "Credit" && (
                  <Field label="Due Date" value={fmtDate(inv.dueDate)} />
                )}

                <div className="lg:col-span-4">
                  <Field label="Narration" value={inv.narration} />
                </div>
              </div>
              {inv.parts?.length > 0 && (
                <div className="mt-6 overflow-x-auto">
                  <h3 className="mb-3 text-sm font-bold tracking-wider text-gray-500 uppercase">
                    Parts
                  </h3>
                  <table className="w-full min-w-[720px] border-collapse text-sm">
                    <thead>
                      <tr className="bg-gray-100 text-left dark:bg-gray-700">
                        {[
                          "Item Code",
                          "Item Name",
                          "HSN",
                          "Unit",
                          "Qty",
                          "Rate",
                          "Amount",
                        ].map((h) => (
                          <th
                            key={h}
                            className="border border-gray-200 px-3 py-2 dark:border-gray-600"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {inv.parts.map((p: any) => (
                        <tr key={p.invoiceItemId}>
                          <td className="border border-gray-200 px-3 py-2 dark:border-gray-600">
                            {p.itemCode}
                          </td>
                          <td className="border border-gray-200 px-3 py-2 dark:border-gray-600">
                            {p.itemName}
                          </td>
                          <td className="border border-gray-200 px-3 py-2 dark:border-gray-600">
                            {p.hsnCode}
                          </td>
                          <td className="border border-gray-200 px-3 py-2 dark:border-gray-600">
                            {p.unit}
                          </td>
                          <td className="border border-gray-200 px-3 py-2 text-right dark:border-gray-600">
                            {Number(p.qty)}
                          </td>
                          <td className="border border-gray-200 px-3 py-2 text-right dark:border-gray-600">
                            {fmt(p.rate)}
                          </td>
                          <td className="border border-gray-200 px-3 py-2 text-right dark:border-gray-600">
                            {fmt(p.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {inv.labour?.length > 0 && (
                <div className="mt-6 overflow-x-auto">
                  <h3 className="mb-3 text-sm font-bold tracking-wider text-gray-500 uppercase">
                    Labour
                  </h3>
                  <table className="w-full min-w-[700px] border-collapse text-sm">
                    <thead>
                      <tr className="bg-gray-100 text-left dark:bg-gray-700">
                        {[
                          "Labour Code",
                          "Labour Name",
                          "Amount",
                          "Tax %",
                          "Tax Amt",
                          "Total",
                        ].map((h) => (
                          <th
                            key={h}
                            className="border border-gray-200 px-3 py-2 dark:border-gray-600"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {inv.labour.map((l: any) => (
                        <tr key={l.invoiceLabourId}>
                          <td className="border border-gray-200 px-3 py-2 dark:border-gray-600">
                            {l.labourCode}
                          </td>
                          <td className="border border-gray-200 px-3 py-2 dark:border-gray-600">
                            {l.labourName}
                          </td>
                          <td className="border border-gray-200 px-3 py-2 text-right dark:border-gray-600">
                            {fmt(l.taxable)}
                          </td>
                          <td className="border border-gray-200 px-3 py-2 text-right dark:border-gray-600">
                            {Number(l.taxAmount) > 0 && Number(l.taxable) > 0
                              ? `${((Number(l.taxAmount) / Number(l.taxable)) * 100).toFixed(2)}%`
                              : "-"}
                          </td>
                          <td className="border border-gray-200 px-3 py-2 text-right dark:border-gray-600">
                            {fmt(l.taxAmount)}
                          </td>
                          <td className="border border-gray-200 px-3 py-2 text-right dark:border-gray-600">
                            {fmt(l.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {/* AMOUNTS */}
              <div className="mt-8 border-t border-dashed border-gray-300 pt-6 dark:border-gray-600">
                <h3 className="mb-4 text-sm font-bold tracking-wider text-gray-500 uppercase">
                  Amount Summary
                </h3>

                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
                  <div>
                    <label className="mb-1 block text-xs text-gray-500">
                      Labour Amount
                    </label>
                    <Input
                      value={fmt(inv.labourAmount)}
                      readOnly
                      disabled
                      className={amtCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-gray-500">
                      Parts Amount
                    </label>
                    <Input
                      value={fmt(inv.partsAmount)}
                      readOnly
                      disabled
                      className={amtCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-gray-500">
                      Taxable Value
                    </label>
                    <Input
                      value={fmt(inv.taxableValue)}
                      readOnly
                      disabled
                      className={amtCls}
                    />
                  </div>

                  {isIgst ? (
                    <div>
                      <label className="mb-1 block text-xs text-gray-500">
                        IGST ({gstPct}%)
                      </label>
                      <Input
                        value={fmt(inv.igstAmount)}
                        readOnly
                        disabled
                        className={amtCls}
                      />
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="mb-1 block text-xs text-gray-500">
                          CGST ({gstPct / 2}%)
                        </label>
                        <Input
                          value={fmt(inv.cgstAmount)}
                          readOnly
                          disabled
                          className={amtCls}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-gray-500">
                          SGST ({gstPct / 2}%)
                        </label>
                        <Input
                          value={fmt(inv.sgstAmount)}
                          readOnly
                          disabled
                          className={amtCls}
                        />
                      </div>
                    </>
                  )}

                  <div className="col-span-2 md:col-span-3 lg:col-span-2">
                    <label className="text-primary-600 mb-1 block text-xs font-semibold">
                      Total Amount
                    </label>
                    <Input
                      value={fmt(inv.grandTotal)}
                      readOnly
                      disabled
                      className="bg-primary/5 text-primary-700 text-right font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* ACTIONS */}
              <div className="mt-8 flex justify-end gap-3">
                <Button variant="outlined" onClick={() => navigate(LIST_PATH)}>
                  Back to List
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </Page>
  );
}
