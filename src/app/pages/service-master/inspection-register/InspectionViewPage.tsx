import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { ArrowLeftIcon } from "@heroicons/react/24/solid";
import { Page } from "@/components/shared/Page";
import { Card, Button } from "@/components/ui";
import { Get, toasterrormsg } from "@/ApiHelper";
import { conditionFields } from "./data";

const fmtDate = (value?: string) => {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}`;
};

export default function InspectionViewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        setLoading(true);
        const res = await Get(`inspection/${id}`, {}, false);
        const row = res?.data?.data || res?.data;
        if (row) setData(row);
        else toasterrormsg("Inspection not found");
      } catch (err: any) {
        toasterrormsg(
          err?.response?.data?.message || "Failed to load inspection details",
        );
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  // Inspection date/time combine ya alag handle karein
  const inspectionDate =
    data?.inspectionDate ||
    (data?.inspectionDateTime
      ? String(data.inspectionDateTime).split(/[T ]/)[0]
      : "");
  const inspectionTime =
    data?.inspectionTime ||
    (data?.inspectionDateTime
      ? (String(data.inspectionDateTime).split(/[T ]/)[1] || "").slice(0, 5)
      : "");

  const basicInfo = data
    ? [
        ["Inspection No.", data.inspectionNo],
        ["Gate Pass No.", data.gatePassNo],
        ["Inspection Date", fmtDate(inspectionDate)],
        ["Inspection Time", inspectionTime || "—"],
        ["Customer Name", data.customerName],
        ["Vehicle Number", data.vehicleNumber],
        ["Vehicle Model", data.vehicleModel],
        ["KM Reading", data.kmReading],
      ]
    : [];

  const conditionInfo = data
    ? [
        ...conditionFields.map(({ name, label }) => [label, data[name]]),
        ["Oil Leakage", data.oilLeakage],
      ]
    : [];

  const photos: string[] = Array.isArray(data?.inspectionPhotos)
    ? data.inspectionPhotos
    : [];

  return (
    <Page title="Inspection Details">
      <div className="transition-content w-full px-(--margin-x) pb-8">
        {/* Header */}
        <div className="flex items-center justify-between py-5 lg:py-6">
          <h2 className="dark:text-dark-50 text-primary border-primary border-b-4 text-xl font-bold tracking-wide lg:text-2xl">
            Inspection Details
          </h2>
          <Button
            type="button"
            color="primary"
            variant="outlined"
            onClick={() => navigate("/service-master/inspection-register")}
            className="flex h-10 w-10 items-center justify-center p-0"
            title="Back"
          >
            <ArrowLeftIcon className="size-5" />
          </Button>
        </div>

        <Card className="space-y-8 p-4 sm:p-6">
          {loading ? (
            <div className="py-10 text-center text-sm text-gray-500">
              Loading inspection details...
            </div>
          ) : !data ? (
            <div className="py-10 text-center text-sm text-gray-500">
              Inspection not found.
            </div>
          ) : (
            <>
              {/* Basic + Vehicle Info */}
              <section>
                <h3 className="dark:text-dark-100 mb-4 border-b pb-2 text-lg font-bold text-gray-800">
                  Inspection & Vehicle Details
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

              {/* Condition Checks */}
              <section>
                <h3 className="dark:text-dark-100 mb-4 border-b pb-2 text-lg font-bold text-gray-800">
                  Vehicle Inspection
                </h3>
                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {conditionInfo.map(([label, value]) => (
                    <div key={label as string}>
                      <dt className="text-xs text-gray-400">{label}</dt>
                      <dd className="dark:text-dark-50 text-sm font-semibold text-gray-800">
                        {value || "—"}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

              {/* Damage & Remarks */}
              <section>
                <h3 className="dark:text-dark-100 mb-4 border-b pb-2 text-lg font-bold text-gray-800">
                  Damage & Remarks
                </h3>
                <div className="space-y-4">
                  <div>
                    <dt className="text-xs text-gray-400">Existing Damage</dt>
                    <dd className="dark:text-dark-50 mt-1 text-sm whitespace-pre-line text-gray-800">
                      {data.existingDamage || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-gray-400">Inspection Remarks</dt>
                    <dd className="dark:text-dark-50 mt-1 text-sm whitespace-pre-line text-gray-800">
                      {data.inspectionRemarks || "—"}
                    </dd>
                  </div>
                </div>
              </section>

              {/* Photos */}
              <section>
                <h3 className="dark:text-dark-100 mb-4 border-b pb-2 text-lg font-bold text-gray-800">
                  Inspection Photos
                </h3>
                {photos.length === 0 ? (
                  <p className="text-sm text-gray-500">No photos uploaded.</p>
                ) : (
                  <div className="flex flex-wrap gap-4">
                    {photos.map((src, i) => (
                      <a
                        key={`${src}-${i}`}
                        href={src}
                        target="_blank"
                        rel="noreferrer"
                        className="block"
                      >
                        <img
                          src={src}
                          alt={`Inspection photo ${i + 1}`}
                          className="h-28 w-28 rounded-md border object-cover hover:opacity-80"
                        />
                      </a>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </Card>
      </div>
    </Page>
  );
}