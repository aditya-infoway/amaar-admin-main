// JobCardForm.tsx
import { useEffect, useState } from "react";
import { Controller, useForm, Resolver, useFieldArray } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useNavigate, useParams } from "react-router";
import { Page } from "@/components/shared/Page";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import { Button, Input } from "@/components/ui";
import { DatePicker } from "@/components/shared/form/Datepicker";
import { Get, Post, Put, toastsuccessmsg, toasterrormsg } from "@/ApiHelper";
import { TextEditor } from "@/components/shared/form/TextEditor";
import { ArrowLeftIcon, PlusIcon, MinusIcon } from "@heroicons/react/24/solid";
import Delta from "quill-delta";

// ---------------- API calls ----------------
const jobCardApi = {
  create: (payload: any) => Post("job-card/create", payload, false),
  update: (payload: any) => Put("job-card/update", payload, false),
  getById: (id: string) => Get(`job-card/${id}`, {}, false),
};

// ---- Dynamic dropdown loader (sirf url / keys badalne hain) ----
const ACTIVE = "active"; // statusOptions ke id jaisi hi value rakho

type Opt = { id: string; label: string; [k: string]: any };

const loadOptions = async (
  url: string,
  idKey: string,
  labelKey: string,
  params: Record<string, any> = {},
): Promise<Opt[]> => {
  try {
    const res = await Get(url, params, false);
    if (res.data?.success) {
      return (res.data.data || []).map((r: any) => ({
        ...r,
        id: String(r[idKey]),
        label: String(r[labelKey] ?? ""),
      }));
    }
  } catch (e) {
    /* neeche toast nahi, dropdown khali rahega */
  }
  return [];
};

// ---- Static options ----
const priorityOptions = [
  { id: "Normal", label: "Normal" },
  { id: "Urgent", label: "Urgent" },
];

const jobCardStatusOptions = [
  { id: "Open", label: "Open" },
  { id: "In Progress", label: "In Progress" },
  { id: "On Hold", label: "On Hold" },
  { id: "Completed", label: "Completed" },
  { id: "Closed", label: "Closed" },
];

// TODO: employee list API se laao
const advisorOptions = [{ id: "1", label: "Advisor A" }];

const todayDate = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const nowTime = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}`;
};

interface JobCardFormValues {
  jobCardNo: string;
  jobCardDate: string;
  jobCardTime: string;
  inspectionId: string;
  gatePassNo: string;
  customerName: string;
  vehicleNumber: string;
  vehicleModel: string;
  jobType: string;
  serviceType: string;
  complaints: { value: string }[];
  technicalDiagnosis?: Delta;
  priority: string;
  estimatedDeliveryDate: string;
  serviceAdvisor: string;
  jobCardRemarks: string;
  jobCardStatus: string;
}

const schema = yup.object({
  jobCardNo: yup.string().notRequired(),
  jobCardDate: yup.string().required("Job Card Date is required"),
  jobCardTime: yup.string().required("Job Card Time is required"),
  inspectionId: yup.string().required("Inspection No. is required"),
  gatePassNo: yup.string().notRequired(),
  customerName: yup.string().notRequired(),
  vehicleNumber: yup.string().notRequired(),
  vehicleModel: yup.string().notRequired(),
  jobType: yup.string().notRequired(),
  serviceType: yup.string().notRequired(),
  complaints: yup
    .array()
    .of(
      yup.object().shape({
        value: yup.string().required("Customer Complaint is required"),
      }),
    )
    .min(1, "At least one complaint is required"),
  technicalDiagnosis: yup.mixed<Delta>().notRequired(),
  priority: yup.string().required("Priority is required"),
  estimatedDeliveryDate: yup.string().notRequired(),
  serviceAdvisor: yup.string().notRequired(),
  jobCardRemarks: yup.string().notRequired(),
  jobCardStatus: yup.string().required("Job Card Status is required"),
});

const emptyFormValues: JobCardFormValues = {
  jobCardNo: "",
  jobCardDate: todayDate(),
  jobCardTime: nowTime(),
  inspectionId: "",
  gatePassNo: "",
  customerName: "",
  vehicleNumber: "",
  vehicleModel: "",
  jobType: "",
  serviceType: "",
  complaints: [{ value: "" }],
  technicalDiagnosis: new Delta(),
  priority: "Normal",
  estimatedDeliveryDate: "",
  serviceAdvisor: "",
  jobCardRemarks: "",
  jobCardStatus: "Open",
};

const sectionTitle =
  "mb-4 flex items-center border-b pb-2 text-lg font-bold text-gray-800";
const textareaCls =
  "dark:bg-dark-800 dark:border-dark-500 dark:text-dark-100 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-primary-500";
const LIST_PATH = "/service-master/job-card";
export function JobCardForm() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const [submitting, setSubmitting] = useState(false);

  const [inspectionOptions, setInspectionOptions] = useState<Opt[]>([]);
  const [jobTypeOptions, setJobTypeOptions] = useState<Opt[]>([]);
  const [serviceTypeOptions, setServiceTypeOptions] = useState<Opt[]>([]);
  const [complaintOptions, setComplaintOptions] = useState<Opt[]>([]);

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors },
  } = useForm<JobCardFormValues>({
    defaultValues: emptyFormValues,
    resolver: yupResolver(schema) as Resolver<JobCardFormValues>,
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "complaints",
  });

  // ---- Dynamic dropdown data ----
  // TODO: url aur keys apne backend ke hisaab se check kar lena
  // ---- Dynamic dropdown data ----
  useEffect(() => {
    (async () => {
      const [insp, jt, st, cp] = await Promise.all([
        loadOptions("inspection/list", "inspectionId", "inspectionNo", {
          excludeJobCard: 1,
          ...(id ? { jobCardId: id } : {}),
        }),
        loadOptions("master/jobtype/list", "jobTypeId", "jobTypeName", {
          status: ACTIVE,
        }),
        loadOptions(
          "master/servicetype/list",
          "serviceTypeId",
          "serviceTypeName",
          {
            status: ACTIVE,
          },
        ),
        loadOptions("master/complaint/list", "complaintId", "complaintName", {
          status: ACTIVE,
        }),
      ]);
      setInspectionOptions(insp);
      setJobTypeOptions(jt);
      setServiceTypeOptions(st);
      setComplaintOptions(cp);
    })();
  }, [id]);
  // Create form khulte hi next Job Card No (preview)
  useEffect(() => {
    if (isEdit) return;
    (async () => {
      try {
        const financialYearId = localStorage.getItem("financialYearId") || "";
        if (!financialYearId) return;
        const res = await Get("job-card/next-no", { financialYearId }, false);
        if (res?.data?.success) {
          setValue("jobCardNo", res.data.data?.jobCardNo || "");
        }
      } catch (error) {
        // preview na aaye to bhi save chalega
      }
    })();
  }, [isEdit, setValue]);
  // ---- Edit mode ----
  useEffect(() => {
    if (isEdit && id) {
      (async () => {
        try {
          const res = await jobCardApi.getById(id);
          const data = res?.data?.data || res?.data;
          if (data) {
            // JSON se aaya plain object ko Delta instance banao
            const rawDiag = data.technicalDiagnosis;
            const diagnosis = new Delta(
              Array.isArray(rawDiag) ? rawDiag : (rawDiag?.ops ?? []),
            );

            reset({
              ...emptyFormValues,
              ...data,
              technicalDiagnosis: diagnosis,
              complaints: data.complaints?.length
                ? data.complaints
                : [{ value: "" }],
            });
          }
        } catch (err) {
          toasterrormsg("Failed to load job card details");
        }
      })();
    }
  }, [id, isEdit, reset]);

  // Inspection select hote hi baaki fields auto
  const handleInspectionSelect = (item: Opt | null) => {
    setValue("inspectionId", item?.id ?? "", { shouldValidate: true });
    setValue("gatePassNo", item?.gatePassNo ?? "");
    setValue("customerName", item?.customerName ?? "");
    setValue("vehicleNumber", item?.vehicleNumber ?? "");
    setValue("vehicleModel", item?.vehicleModel ?? "");
  };
  const onSubmit = async (data: JobCardFormValues) => {
    try {
      setSubmitting(true);

      // sirf form ki fields (backend ka extra data hata do)
      const clean = Object.fromEntries(
        Object.keys(emptyFormValues).map((k) => [k, (data as any)[k]]),
      ) as Partial<JobCardFormValues>;
      delete clean.jobCardNo; // backend khud generate karta hai

      let res;
      if (isEdit && id) {
        res = await jobCardApi.update({ ...clean, id: Number(id) });
      } else {
        res = await jobCardApi.create({
          ...clean,
          financialYearId: Number(localStorage.getItem("financialYearId") || 0),
          createdBy: Number(localStorage.getItem("companyId") || 0),
          createdType: "Super Admin",
        });
      }

      if (res?.data?.success === false) {
        toasterrormsg(res.data.message || "Something went wrong.");
        return;
      }

      toastsuccessmsg(
        `Job Card ${isEdit ? "updated" : "created"} successfully`,
      );
      navigate(LIST_PATH);
    } catch (err: any) {
      toasterrormsg("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const renderCombobox = (
    name:
      | "jobType"
      | "serviceType"
      | "priority"
      | "serviceAdvisor"
      | "jobCardStatus",
    label: string,
    placeholder: string,
    options: Opt[],
  ) => (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange } }) => (
        <Combobox
          data={options}
          value={options.find((o) => o.id === value) || null}
          onChange={(item: Opt | null) => onChange(item?.id || "")}
          label={label}
          placeholder={placeholder}
          displayField="label"
          error={errors[name]?.message as string | undefined}
        />
      )}
    />
  );

  return (
    <Page title={isEdit ? "Edit Job Card" : "Create Job Card"}>
      <div className="transition-content w-full pb-5">
        <div className="mb-6 flex items-center justify-between p-6 pb-0">
          <h1 className="text-primary text-2xl font-bold underline underline-offset-4">
            {isEdit ? "Edit Job Card" : "Create Job Card"}
          </h1>
          <Button
            type="button"
            variant="outlined"
            color="primary"
            onClick={() => navigate(LIST_PATH)}
            className="flex h-10 w-10 items-center justify-center p-0"
            title="Back"
          >
            <ArrowLeftIcon className="size-5" />
          </Button>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="dark:bg-dark-800 space-y-8 rounded-lg bg-white p-6 shadow-sm"
        >
          {/* SECTION 1: Job Card Details */}
          <div>
            <h2 className={sectionTitle}>Job Card Details</h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
              <Input
                {...register("jobCardNo")}
                label="Job Card No."
                placeholder="Auto generated"
                readOnly
                disabled
              />
              <Controller
                control={control}
                name="jobCardDate"
                render={({ field: { value, onChange } }) => (
                  <DatePicker
                    label={
                      <>
                        Job Card Date <span className="text-red-500">*</span>
                      </>
                    }
                    placeholder="Choose date..."
                    value={value}
                    onChange={(_dates, dateStr) => onChange(dateStr)}
                    error={errors.jobCardDate?.message}
                  />
                )}
              />

              <Controller
                control={control}
                name="jobCardTime"
                render={({ field: { value, onChange } }) => (
                  <DatePicker
                    label={
                      <>
                        Job Card Time <span className="text-red-500">*</span>
                      </>
                    }
                    placeholder="Choose time..."
                    value={value}
                    onChange={(_dates, timeStr) => onChange(timeStr)}
                    options={{
                      enableTime: true,
                      noCalendar: true,
                      dateFormat: "H:i",
                      time_24hr: true,
                    }}
                    error={errors.jobCardTime?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="inspectionId"
                render={({ field: { value } }) => (
                  <Combobox
                    data={inspectionOptions}
                    value={
                      inspectionOptions.find((o) => o.id === value) || null
                    }
                    onChange={handleInspectionSelect}
                    label={
                      <>
                        Inspection No <span className="text-red-500">*</span>
                      </>
                    }
                    placeholder="Search or Select Inspection"
                    displayField="label"
                    error={errors.inspectionId?.message}
                  />
                )}
              />
            </div>
          </div>

          {/* SECTION 2: Inspection se auto aane wali details */}
          <div>
            <h2 className={sectionTitle}>Customer & Vehicle</h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
              <Input
                {...register("gatePassNo")}
                label="Gate Pass No."
                placeholder="Auto"
                readOnly
              />
              <Input
                {...register("customerName")}
                label="Customer Name"
                placeholder="Auto"
                readOnly
              />
              <Input
                {...register("vehicleNumber")}
                label="Vehicle Number"
                placeholder="Auto"
                readOnly
              />
              <Input
                {...register("vehicleModel")}
                label="Vehicle Model"
                placeholder="Auto"
                readOnly
              />
            </div>
          </div>

          {/* SECTION 3: Service Details */}
          <div>
            <h2 className={sectionTitle}>Service Details</h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {renderCombobox(
                "jobType",
                "Job Type",
                "Select Job Type",
                jobTypeOptions,
              )}
              {renderCombobox(
                "serviceType",
                "Service Type",
                "Select Service Type",
                serviceTypeOptions,
              )}

              {/* Customer Complaint (dropdown + plus/minus) */}
              <div className="md:col-span-2">
                <div className="flex flex-col gap-3">
                  {fields.map((field, index) => (
                    <div
                      key={field.id}
                      className="flex w-full items-start gap-2"
                    >
                      <div className="flex-1">
                        <Controller
                          control={control}
                          name={`complaints.${index}.value` as const}
                          render={({ field: { value, onChange } }) => (
                            <Combobox
                              data={complaintOptions}
                              value={
                                complaintOptions.find((o) => o.id === value) ||
                                null
                              }
                              onChange={(item: Opt | null) =>
                                onChange(item?.id || "")
                              }
                              label={`Customer Complaint ${index + 1}`}
                              placeholder="Search or Select Complaint"
                              displayField="label"
                              error={errors.complaints?.[index]?.value?.message}
                            />
                          )}
                        />
                      </div>

                      {index === 0 && (
                        <button
                          type="button"
                          onClick={() => append({ value: "" })}
                          className="dark:bg-dark-800 dark:border-dark-500 mt-6 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-md border border-gray-300 bg-gray-50 text-gray-600 shadow-sm transition-colors hover:bg-gray-200 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white"
                          title="Add Complaint"
                        >
                          <PlusIcon className="h-5 w-5" />
                        </button>
                      )}

                      {index > 0 && (
                        <button
                          type="button"
                          onClick={() => remove(index)}
                          className="dark:bg-dark-800 dark:border-dark-500 mt-6 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-md border border-gray-300 bg-red-50 text-red-600 shadow-sm transition-colors hover:bg-red-100 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-900/30 dark:hover:text-red-300"
                          title="Remove Complaint"
                        >
                          <MinusIcon className="h-5 w-5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="md:col-span-2">
                <Controller
                  name="technicalDiagnosis"
                  control={control}
                  render={({ field }) => (
                    <TextEditor
                      label="Technical Diagnosis"
                      placeholder="Enter Technical Diagnosis"
                      error={errors.technicalDiagnosis?.message}
                      value={field.value}
                      onChange={(delta) => field.onChange(delta)}
                    />
                  )}
                />
              </div>
            </div>
          </div>

          {/* SECTION 4: Assignment */}
          <div>
            <h2 className={sectionTitle}>Assignment</h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
              {renderCombobox(
                "priority",
                "Priority",
                "Select Priority",
                priorityOptions,
              )}
              <Controller
                control={control}
                name="estimatedDeliveryDate"
                render={({ field: { value, onChange } }) => (
                  <DatePicker
                    label="Estimated Delivery Date"
                    placeholder="Choose date..."
                    value={value}
                    onChange={(_dates, dateStr) => onChange(dateStr)}
                    error={errors.estimatedDeliveryDate?.message}
                  />
                )}
              />
              {renderCombobox(
                "serviceAdvisor",
                "Service Advisor",
                "Select Advisor",
                advisorOptions,
              )}
              {renderCombobox(
                "jobCardStatus",
                "Job Card Status",
                "Select Status",
                jobCardStatusOptions,
              )}

              <div className="md:col-span-4">
                <label className="dark:text-dark-100 mb-1 block text-sm font-medium text-gray-700">
                  Job Card Remarks
                </label>
                <textarea
                  {...register("jobCardRemarks")}
                  rows={3}
                  className={textareaCls}
                  placeholder="Enter job card remarks"
                />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="dark:border-dark-500 mt-6 flex justify-end gap-3 border-t border-gray-200 pt-6">
            <Button
              type="button"
              onClick={() => navigate(LIST_PATH)}
              variant="outlined"
              color="primary"
            >
              Cancel
            </Button>
            <Button type="submit" color="primary" disabled={submitting}>
              {submitting ? "Saving..." : "Submit"}
            </Button>
          </div>
        </form>
      </div>
    </Page>
  );
}
