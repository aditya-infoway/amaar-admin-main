import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { ArrowLeftIcon } from "@heroicons/react/24/solid";
import Delta from "quill-delta";

import { Page } from "@/components/shared/Page";
import { Card, Button } from "@/components/ui";
import { Get, toasterrormsg } from "@/ApiHelper";

const fmtDate = (value?: string) => {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}`;
};

const statusClass = (val: string) =>
  val === "Completed" || val === "Closed"
    ? "bg-green-100 text-green-700"
    : val === "On Hold"
      ? "bg-red-100 text-red-700"
      : val === "In Progress"
        ? "bg-amber-100 text-amber-700"
        : "bg-blue-100 text-blue-700";

export default function JobCardViewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        setLoading(true);
        const res = await Get(`job-card/${id}`, {}, false);
        const row = res?.data?.data || res?.data;
        if (row) setData(row);
        else toasterrormsg("Job card not found");
      } catch (err: any) {
        toasterrormsg(
          err?.response?.data?.message || "Failed to load job card details",
        );
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const basicInfo = data
    ? [
        ["Job Card No.", data.jobCardNo],
        ["Job Card Date", fmtDate(data.jobCardDate)],
        ["Job Card Time", data.jobCardTime || "—"],
        ["Inspection No.", data.inspectionNo || data.inspectionId || "—"],
        ["Gate Pass No.", data.gatePassNo],
        ["Customer Name", data.customerName],
        ["Vehicle Number", data.vehicleNumber],
        ["Vehicle Model", data.vehicleModel],
      ]
    : [];

  const serviceInfo = data
    ? [
        ["Job Type", data.jobTypeName || data.jobType],
        ["Service Type", data.serviceTypeName || data.serviceType],
        ["Priority", data.priority],
        ["Estimated Delivery Date", fmtDate(data.estimatedDeliveryDate)],
        ["Service Advisor", data.serviceAdvisorName || data.serviceAdvisor],
        ["Job Card Status", data.jobCardStatus || data.status],
      ]
    : [];

  // Technical Diagnosis (Delta -> plain text)
  const diagnosisText = (() => {
    const raw = data?.technicalDiagnosis;
    if (!raw) return "—";
    try {
      const delta = Array.isArray(raw)
        ? new Delta(raw)
        : new Delta(raw?.ops ?? []);
      return delta.ops?.map((op: any) => op.insert).join("") || "—";
    } catch {
      return String(raw);
    }
  })();

  return (
    <Page title="Job Card Details">
      <div className="transition-content w-full px-(--margin-x) pb-8">
        <div className="flex items-center justify-between py-5 lg:py-6">
          <h2 className="dark:text-dark-50 text-primary border-primary border-b-4 text-xl font-bold tracking-wide lg:text-2xl">
            Job Card Details
          </h2>
          <Button
            type="button"
            color="primary"
            variant="outlined"
            onClick={() => navigate("/service-master/job-card")}
            className="flex h-10 w-10 items-center justify-center p-0"
            title="Back"
          >
            <ArrowLeftIcon className="size-5" />
          </Button>
        </div>

        <Card className="space-y-8 p-4 sm:p-6">
          {loading ? (
            <div className="py-10 text-center text-sm text-gray-500">
              Loading job card details...
            </div>
          ) : !data ? (
            <div className="py-10 text-center text-sm text-gray-500">
              Job card not found.
            </div>
          ) : (
            <>
              {/* Basic Info */}
              <section>
                <h3 className="dark:text-dark-100 mb-4 border-b pb-2 text-lg font-bold text-gray-800">
                  Job Card & Customer Details
                </h3>
                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {basicInfo.map(([label, value]) => (
                    <div key={label as string}>
                      <dt className="text-xs text-gray-400">{label}</dt>
                      <dd className="dark:text-dark-50 text-sm font-semibold text-gray-800">
                        {value || "—"}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

              {/* Service Details */}
              <section>
                <h3 className="dark:text-dark-100 mb-4 border-b pb-2 text-lg font-bold text-gray-800">
                  Service Details
                </h3>
                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {serviceInfo.map(([label, value]) => (
                    <div key={label as string}>
                      <dt className="text-xs text-gray-400">{label}</dt>
                      <dd className="dark:text-dark-50 text-sm font-semibold text-gray-800">
                        {label === "Job Card Status" ? (
                          <span
                            className={`rounded px-2 py-1 text-xs font-medium ${statusClass(
                              String(value || ""),
                            )}`}
                          >
                            {value || "—"}
                          </span>
                        ) : (
                          value || "—"
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

              {/* Complaints */}
            {/* Complaints */}
<section>
  <h3 className="dark:text-dark-100 mb-4 border-b pb-2 text-lg font-bold text-gray-800">
    Customer Complaints
  </h3>
  {Array.isArray(data.complaints) && data.complaints.length > 0 ? (
    <ul className="list-inside list-disc space-y-1 text-sm text-gray-700 dark:text-dark-100">
      {data.complaints.map((c: any, i: number) => (
        <li key={i}>
          {c.complaintName || (typeof c === "string" ? c : c.value) || "—"}
        </li>
      ))}
    </ul>
  ) : (
    <p className="text-sm text-gray-500">No complaints recorded.</p>
  )}
</section>

              {/* Technical Diagnosis & Remarks */}
              <section>
                <h3 className="dark:text-dark-100 mb-4 border-b pb-2 text-lg font-bold text-gray-800">
                  Diagnosis & Remarks
                </h3>
                <div className="space-y-4">
                  <div>
                    <dt className="text-xs text-gray-400">Technical Diagnosis</dt>
                    <dd className="dark:text-dark-50 mt-1 text-sm whitespace-pre-line text-gray-800">
                      {diagnosisText}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-gray-400">Job Card Remarks</dt>
                    <dd className="dark:text-dark-50 mt-1 text-sm whitespace-pre-line text-gray-800">
                      {data.jobCardRemarks || "—"}
                    </dd>
                  </div>
                </div>
              </section>
            </>
          )}
        </Card>
      </div>
    </Page>
  );
}