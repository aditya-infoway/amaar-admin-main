import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ChevronLeftIcon } from "@heroicons/react/20/solid";

import { Page } from "@/components/shared/Page";
import { Button, Input } from "@/components/ui";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import { DatePicker } from "@/components/shared/form/Datepicker";
import { Get, Post, toasterrormsg, toastsuccessmsg } from "@/ApiHelper";

const LIST_PATH = "/service-master/jobcard-close";

interface JobCardOption {
  id: number;
  jobCardNo: string;
}

interface PartRow {
  itemId: number;
  itemCode: string;
  itemName: string;
  hsnCode?: string;
  unit?: string;
  issuedQty: number;
  returnedQty: number;
  netQty: number;
}

interface LabourRow {
  id: number;
  labourCode?: string;
  labourName: string;
  amount: number;
}

const pad = (n: number) => String(n).padStart(2, "0");
const getToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const formatDateForApi = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const labelCls = "dark:text-dark-300 mb-1 block text-sm font-medium text-gray-700";
const thCls = "px-4 py-3 text-left text-xs font-semibold uppercase";
const tdCls = "px-4 py-3 text-sm";

export function JobCardCloseForm() {
  const navigate = useNavigate();

  const [closeNo, setCloseNo] = useState("");
  const [closeDate, setCloseDate] = useState<string>(getToday());
  const [remarks, setRemarks] = useState("");

  const [jobCards, setJobCards] = useState<JobCardOption[]>([]);
  const [jobCardLoading, setJobCardLoading] = useState(false);
  const [selectedJobCard, setSelectedJobCard] = useState<JobCardOption | null>(null);

  const [parts, setParts] = useState<PartRow[]>([]);
  const [labour, setLabour] = useState<LabourRow[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  /* ---------- next Close No ---------- */
  useEffect(() => {
    (async () => {
      try {
        const financialYearId = localStorage.getItem("financialYearId");
        const res = await Get("jobcard-close/next-close-no", { financialYearId }, false);
        setCloseNo(res?.data?.success ? res.data.data?.closeNo || "" : "");
      } catch {
        setCloseNo("");
      }
    })();
  }, []);

  /* ---------- Job Cards ---------- */
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setJobCardLoading(true);
        const financialYearId = localStorage.getItem("financialYearId");
        const params: Record<string, any> = { _t: Date.now() };
        if (financialYearId) params.financialYearId = Number(financialYearId);
        const res = await Get("job-card/list", params, false);
        if (!mounted) return;
        const list: any[] =
          res?.data?.success && Array.isArray(res.data.data) ? res.data.data : [];
        setJobCards(list.map((r) => ({ id: Number(r.jobCardId), jobCardNo: r.jobCardNo })));
      } catch (e: any) {
        if (mounted) {
          setJobCards([]);
          toasterrormsg(e?.response?.data?.message || "Failed to load Job Cards");
        }
      } finally {
        if (mounted) setJobCardLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  /* ---------- Job card select hone par sara data ---------- */
  useEffect(() => {
    let mounted = true;
    setParts([]);
    setLabour([]);
    if (!selectedJobCard) return;

    (async () => {
      try {
        setDetailLoading(true);
        const res = await Get(
          "jobcard-close/details",
          { jobCardId: selectedJobCard.id, _t: Date.now() },
          false,
        );
        if (!mounted) return;
        if (res?.data?.success) {
          const d = res.data.data || {};
          setParts(
            (d.parts || []).map((r: any) => ({
              itemId: Number(r.itemId),
              itemCode: r.itemCode ?? "",
              itemName: r.itemName ?? "",
              hsnCode: r.hsnCode ?? "",
              unit: r.unit ?? "",
              issuedQty: Number(r.issuedQty) || 0,
              returnedQty: Number(r.returnedQty) || 0,
              netQty: Number(r.netQty ?? (Number(r.issuedQty) || 0) - (Number(r.returnedQty) || 0)),
            })),
          );
          setLabour(
            (d.labour || []).map((r: any, i: number) => ({
              id: Number(r.id ?? r.partsIssueLabourId ?? i),
              labourCode: r.labourCode ?? "",
              labourName: r.labourName ?? "",
              amount: Number(r.amount) || 0,
            })),
          );
        } else {
          toasterrormsg(res?.data?.message || "Failed to load job card details");
        }
      } catch (e: any) {
        if (mounted) toasterrormsg(e?.response?.data?.message || "Failed to load job card details");
      } finally {
        if (mounted) setDetailLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [selectedJobCard]);

  /* ---------- totals ---------- */
  const totals = useMemo(
    () => ({
      items: parts.length,
      issued: parts.reduce((s, r) => s + r.issuedQty, 0),
      returned: parts.reduce((s, r) => s + r.returnedQty, 0),
      net: parts.reduce((s, r) => s + r.netQty, 0),
      labour: labour.reduce((s, r) => s + r.amount, 0),
    }),
    [parts, labour],
  );

  const handleSave = async () => {
    if (!selectedJobCard) {
      toasterrormsg("Please select a Job Card");
      return;
    }
    if (!closeDate) {
      toasterrormsg("Please select Close Date");
      return;
    }
    try {
      setSaving(true);
      const financialYearId = localStorage.getItem("financialYearId");
      const res = await Post(
        "jobcard-close/create",
        {
          jobCardId: selectedJobCard.id,
          closeDate,
          remarks: remarks || null,
          financialYearId: financialYearId ? Number(financialYearId) : null,
          createdBy: Number(localStorage.getItem("companyId") || 0),
          createdType: "Super Admin",
        },
        false,
      );
      if (res?.data?.success || res?.data?.status === 200) {
        toastsuccessmsg("Job card closed successfully");
        navigate(LIST_PATH);
      } else {
        toasterrormsg(res?.data?.message || "Failed to close job card");
      }
    } catch (e: any) {
      toasterrormsg(e?.response?.data?.message || e?.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  const summaryCard = (label: string, value: string | number) => (
    <div className="dark:border-dark-600 rounded-lg border border-gray-200 p-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-primary-600 text-lg font-bold">{value}</p>
    </div>
  );

  return (
    <Page title="Jobcard Close">
      <div className="transition-content w-full pb-5">
        <div className="flex items-center justify-between px-5 py-5 lg:px-6 lg:py-6">
          <h2 className="text-primary dark:text-dark-50 text-xl font-bold tracking-wide">
            Jobcard Close
          </h2>
          <Link to={LIST_PATH}>
            <Button color="primary" variant="outlined" className="gap-1">
              <ChevronLeftIcon className="size-5" /> Back
            </Button>
          </Link>
        </div>

        <div className="dark:border-dark-600 dark:bg-dark-800 mx-5 mb-6 rounded-xl border border-gray-200 bg-white p-5 lg:mx-6">
          {/* ROW 1 */}
          <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className={labelCls}>Close No.</label>
              <Input
                value={closeNo}
                placeholder="Auto"
                disabled
                className="dark:bg-dark-700 bg-gray-50"
              />
            </div>

            <DatePicker
              label="Close Date"
              value={closeDate}
              onChange={(dates: Date[]) => {
                const picked = dates?.[0];
                setCloseDate(picked ? formatDateForApi(picked) : "");
              }}
              placeholder="Select Date"
            />

            <Combobox
              data={jobCards}
              displayField="jobCardNo"
              value={selectedJobCard}
              onChange={setSelectedJobCard}
              placeholder={jobCardLoading ? "Loading Job Cards..." : "Search Job Card"}
              label="Select Job Card"
              searchFields={["jobCardNo"]}
              disabled={jobCardLoading}
            />

            <div>
              <label className={labelCls}>Remarks</label>
              <Input
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Enter remarks"
              />
            </div>
          </div>

          {/* SUMMARY */}
          {selectedJobCard && (
            <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
              {summaryCard("Total Items", totals.items)}
              {summaryCard("Issued Qty", totals.issued)}
              {summaryCard("Returned Qty", totals.returned)}
              {summaryCard("Net Parts Qty", totals.net)}
              {summaryCard("Labour Total", totals.labour.toFixed(2))}
            </div>
          )}

          {/* PARTS TABLE */}
          <div className="dark:border-dark-600 border-t border-gray-200 pt-6">
            <h3 className="mb-3 text-lg font-semibold text-gray-800 dark:text-gray-200">
              Spare Parts (Issue / Return)
            </h3>
            <div className="dark:border-dark-600 max-h-80 overflow-auto rounded-lg border border-gray-200">
              <table className="dark:divide-dark-600 min-w-full divide-y divide-gray-200">
                <thead className="dark:bg-dark-700 sticky top-0 z-10 bg-gray-50">
                  <tr>
                    {["Item Code", "Item Name", "HSN Code", "Unit", "Issued", "Returned", "Net Qty"].map(
                      (h) => (
                        <th key={h} className={thCls}>{h}</th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody className="dark:divide-dark-600 dark:bg-dark-800 divide-y divide-gray-200 bg-white">
                  {parts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                        {detailLoading
                          ? "Loading..."
                          : selectedJobCard
                            ? "No parts issued for this job card."
                            : "Select a job card to see its parts."}
                      </td>
                    </tr>
                  ) : (
                    parts.map((r) => (
                      <tr key={r.itemId}>
                        <td className={tdCls}>{r.itemCode}</td>
                        <td className={tdCls}>{r.itemName}</td>
                        <td className={tdCls}>{r.hsnCode || "—"}</td>
                        <td className={tdCls}>{r.unit || "—"}</td>
                        <td className={tdCls}>{r.issuedQty}</td>
                        <td className={tdCls}>{r.returnedQty}</td>
                        <td className={`${tdCls} text-primary-600 font-bold`}>{r.netQty}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* LABOUR TABLE */}
          <div className="dark:border-dark-600 mt-8 border-t border-gray-200 pt-6">
            <h3 className="mb-3 text-lg font-semibold text-gray-800 dark:text-gray-200">
              Labour
            </h3>
            <div className="dark:border-dark-600 max-h-80 overflow-auto rounded-lg border border-gray-200">
              <table className="dark:divide-dark-600 min-w-full divide-y divide-gray-200">
                <thead className="dark:bg-dark-700 sticky top-0 z-10 bg-gray-50">
                  <tr>
                    {["Labour Code", "Labour Name", "Amount"].map((h) => (
                      <th key={h} className={thCls}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="dark:divide-dark-600 dark:bg-dark-800 divide-y divide-gray-200 bg-white">
                  {labour.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-4 py-8 text-center text-gray-500">
                        {detailLoading
                          ? "Loading..."
                          : selectedJobCard
                            ? "No labour added for this job card."
                            : "Select a job card to see its labour."}
                      </td>
                    </tr>
                  ) : (
                    labour.map((r) => (
                      <tr key={r.id}>
                        <td className={tdCls}>{r.labourCode || "—"}</td>
                        <td className={tdCls}>{r.labourName}</td>
                        <td className={`${tdCls} text-primary-600 font-bold`}>
                          {r.amount.toFixed(2)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <Button
              color="primary"
              onClick={handleSave}
              disabled={saving || !selectedJobCard}
              className="px-8"
            >
              {saving ? "Saving..." : "Close Job Card"}
            </Button>
          </div>
        </div>
      </div>
    </Page>
  );
}