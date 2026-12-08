// JobCardForm.tsx
import { useEffect, useState } from "react";
import { Controller, useForm, Resolver, useFieldArray } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useNavigate, useParams } from "react-router";
import { Page } from "@/components/shared/Page";
import { Listbox } from "@/components/shared/form/StyledListbox";
import { Button, Input } from "@/components/ui";
import { DatePicker } from "@/components/shared/form/Datepicker";
import { Combobox } from "@/components/shared/form/StyledCombobox";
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
//   -----------------------------------------------------------------------------------

interface JobCardFormValues {
  jobCardDate: string;
  jobCardType: string;
  jobCardNo: string;
  gateEntryNo: string;
  customerName: string;
  mobileNumber: string;
  gstin: string;
  vehicleProduct: string;
  chassisNumber: string;
  registrationNumber: string;
  vehicleModel: string;
  odometerReading: string;
  complaintDetails: { value: string }[]; // Changed to array
  serviceCategory: string;
  initialInspectionRemarks?: Delta;
  diagnosis?: Delta;
  serviceAdvisor: string;
  supervision: string;
  priority: string;
  expectedDeliveryDate: string;
}

// ---- Options for dropdowns ----
const jobCardTypeOptions = [
  { id: "General Service", label: "General Service" },
  { id: "Repair", label: "Repair" },
];

const serviceCategoryOptions = [
  { id: "Mechanical", label: "Mechanical" },
  { id: "Electrical", label: "Electrical" },
  { id: "Hydraulic", label: "Hydraulic" },
  { id: "Body", label: "Body" },
  { id: "Other", label: "Other" },
];

const priorityOptions = [
  { id: "Normal", label: "Normal" },
  { id: "Urgent", label: "Urgent" },
];

const customerOptions = [{ id: "1", label: "John Doe" }];
const vehicleOptions = [{ id: "1", label: "Truck A" }];
const advisorOptions = [{ id: "1", label: "Advisor A" }];
const supervisorOptions = [{ id: "1", label: "Supervisor B" }];

// ---- Validation Schema ----
const schema = yup.object({
  jobCardDate: yup.string().required("Job Card Date is required"),
  jobCardType: yup.string().notRequired(),
  jobCardNo: yup.string().notRequired(),
  gateEntryNo: yup.string().notRequired(),
  customerName: yup.string().required("Customer Name is required"),
  mobileNumber: yup.string().notRequired(),
  gstin: yup.string().notRequired(),
  vehicleProduct: yup.string().notRequired(),
  chassisNumber: yup.string().notRequired(),
  registrationNumber: yup.string().notRequired(),
  vehicleModel: yup.string().notRequired(),
  odometerReading: yup.string().notRequired(),
  complaintDetails: yup
    .array()
    .of(
      yup.object().shape({
        value: yup.string().required("Complaint Details is required"),
      }),
    )
    .min(1, "At least one complaint detail is required"),
  serviceCategory: yup.string().notRequired(),
  initialInspectionRemarks: yup.mixed<Delta>().notRequired(),
  diagnosis: yup.mixed<Delta>().notRequired(),
  serviceAdvisor: yup.string().notRequired(),
  supervision: yup.string().notRequired(),
  priority: yup.string().required("Priority is required"),
  expectedDeliveryDate: yup.string().notRequired(),
});

const emptyFormValues: JobCardFormValues = {
  jobCardDate: new Date().toISOString().split("T")[0],
  jobCardType: "",
  jobCardNo: "",
  gateEntryNo: "",
  customerName: "",
  mobileNumber: "",
  gstin: "",
  vehicleProduct: "",
  chassisNumber: "",
  registrationNumber: "",
  vehicleModel: "",
  odometerReading: "",
  complaintDetails: [{ value: "" }], // Start with 1 row
  serviceCategory: "",
  initialInspectionRemarks: new Delta(),
  diagnosis: new Delta(),
  serviceAdvisor: "",
  supervision: "",
  priority: "Normal",
  expectedDeliveryDate: "",
};

export function JobCardForm() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<JobCardFormValues>({
    defaultValues: emptyFormValues,
    resolver: yupResolver(schema) as Resolver<JobCardFormValues>,
  });

  // Setup Field Array
  const { fields, append, remove } = useFieldArray({
    control,
    name: "complaintDetails",
  });

  // Fetch data for edit mode
  useEffect(() => {
    if (isEdit && id) {
      (async () => {
        try {
          const res = await jobCardApi.getById(id);
          const data = res?.data?.data || res?.data;
          if (data) {
            reset({
              ...emptyFormValues,
              ...data,
              complaintDetails: data.complaintDetails?.length
                ? data.complaintDetails
                : [{ value: "" }],
            });
          }
        } catch (err) {
          toasterrormsg("Failed to load job card details");
        }
      })();
    }
  }, [id, isEdit, reset]);

  const onSubmit = async (data: JobCardFormValues) => {
    try {
      setSubmitting(true);
      let res;

      if (isEdit && id) {
        res = await jobCardApi.update({ ...data, id });
      } else {
        res = await jobCardApi.create(data);
      }

      if (res?.data?.success === false) {
        toasterrormsg(res.data.message || "Something went wrong.");
        return;
      }

      toastsuccessmsg(
        `Job Card ${isEdit ? "updated" : "created"} successfully`,
      );
      navigate("/service-master");
    } catch (err: any) {
      toasterrormsg("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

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
            onClick={() => navigate("/service-master")}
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
            <h2 className="mb-4 flex items-center border-b pb-2 text-lg font-bold text-gray-800">
              <span className="mr-2 text-blue-600">*</span> Job Card Details
            </h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
              <Controller
                control={control}
                name="jobCardDate"
                render={({ field: { value, onChange } }) => (
                  <DatePicker
                    label="Job Card Date *"
                    value={value}
                    onChange={(selectedDates: Date[]) => {
                      const picked = selectedDates?.[0];
                      onChange(
                        picked ? picked.toISOString().split("T")[0] : "",
                      );
                    }}
                    placeholder="Select Date"
                    error={errors.jobCardDate?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="jobCardType"
                render={({ field: { value, onChange } }) => (
                  <Listbox
                    data={jobCardTypeOptions}
                    value={
                      jobCardTypeOptions.find((o) => o.id === value) || null
                    }
                    onChange={(item) => onChange(item.id)}
                    label="Job Card Type"
                    placeholder="Select Type"
                    displayField="label"
                    error={errors.jobCardType?.message}
                  />
                )}
              />
              <Input
                {...register("jobCardNo")}
                label="Job Card No."
                placeholder="Enter Job Card No."
                error={errors.jobCardNo?.message}
              />
              <Input
                {...register("gateEntryNo")}
                label="Gate Entry No."
                placeholder="Enter Gate Entry No."
                error={errors.gateEntryNo?.message}
              />
            </div>
          </div>

          {/* SECTION 2: Customer Information */}
          <div>
            <h2 className="mb-4 flex items-center border-b pb-2 text-lg font-bold text-gray-800">
              <span className="mr-2 text-blue-600">*</span> Customer Information
            </h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <Controller
                control={control}
                name="customerName"
                render={({ field: { value, onChange } }) => (
                  <Combobox
                    data={customerOptions}
                    value={
                      customerOptions.find((o) => o.label === value) || null
                    }
                    onChange={(item: { label: string } | null) =>
                      onChange(item?.label || "")
                    }
                    label="Customer Name *"
                    placeholder="Search or Select Customer"
                    displayField="label"
                    error={errors.customerName?.message}
                  />
                )}
              />
              <Input
                {...register("mobileNumber")}
                label="Mobile Number"
                placeholder="Enter Mobile Number"
                error={errors.mobileNumber?.message}
              />
              <Input
                {...register("gstin")}
                label="GSTIN"
                placeholder="Enter GSTIN"
                error={errors.gstin?.message}
              />
            </div>
          </div>

          {/* SECTION 3: Vehicle Information */}
          <div>
            <h2 className="mb-4 flex items-center border-b pb-2 text-lg font-bold text-gray-800">
              <span className="mr-2 text-blue-600">*</span> Vehicle Information
            </h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <Controller
                control={control}
                name="vehicleProduct"
                render={({ field: { value, onChange } }) => (
                  <Combobox
                    data={vehicleOptions}
                    value={
                      vehicleOptions.find((o) => o.label === value) || null
                    }
                    onChange={(item: { label: string } | null) =>
                      onChange(item?.label || "")
                    }
                    label="Vehicle / Product"
                    placeholder="Select Vehicle"
                    displayField="label"
                    error={errors.vehicleProduct?.message}
                  />
                )}
              />
              <Input
                {...register("chassisNumber")}
                label="Chassis Number"
                placeholder="Enter Chassis Number"
                error={errors.chassisNumber?.message}
              />
              <Input
                {...register("registrationNumber")}
                label="Registration Number"
                placeholder="Enter Registration Number"
                error={errors.registrationNumber?.message}
              />
              <Input
                {...register("vehicleModel")}
                label="Vehicle Model"
                placeholder="Enter Vehicle Model"
                error={errors.vehicleModel?.message}
              />
              <Input
                {...register("odometerReading")}
                label="Odometer Reading"
                placeholder="Enter Odometer Reading"
                error={errors.odometerReading?.message}
              />

              {/* Dynamic Complaint Details */}
              <div className="md:col-span-2">
                <div className="flex flex-col gap-3">
                  {fields.map((field, index) => (
                    <div
                      key={field.id}
                      className="flex w-full items-start gap-2"
                    >
                      <div className="flex-1">
                        <Input
                          {...register(
                            `complaintDetails.${index}.value` as const,
                          )}
                          label={`Complaint Detail ${index + 1}`}
                          placeholder="Enter Complaint Details"
                          error={
                            errors.complaintDetails?.[index]?.value?.message
                          }
                        />
                      </div>

                      {/* Plus button on the first input only */}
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

                      {/* Minus button on all inputs after the first one */}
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
            </div>
          </div>

          {/* SECTION 4: Service & Inspection */}
          <div>
            <h2 className="mb-4 flex items-center border-b pb-2 text-lg font-bold text-gray-800">
              <span className="mr-2 text-blue-600">*</span> Service & Inspection
            </h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Controller
                control={control}
                name="serviceCategory"
                render={({ field: { value, onChange } }) => (
                  <Listbox
                    data={serviceCategoryOptions}
                    value={
                      serviceCategoryOptions.find((o) => o.id === value) || null
                    }
                    onChange={(item) => onChange(item.id)}
                    label="Service Category"
                    placeholder="Select Category"
                    displayField="label"
                    error={errors.serviceCategory?.message}
                  />
                )}
              />
              <div className="md:col-span-2">
                <Controller
                  name="initialInspectionRemarks"
                  control={control}
                  render={({ field }) => (
                    <TextEditor
                      label="Initial Inspection Remarks"
                      placeholder="Enter Initial Inspection Remarks"
                      error={errors.initialInspectionRemarks?.message}
                      value={field.value}
                      onChange={(delta) => field.onChange(delta)}
                    />
                  )}
                />
              </div>
              <div className="md:col-span-2">
                <Controller
                  name="diagnosis"
                  control={control}
                  render={({ field }) => (
                    <TextEditor
                      label="Diagnosis"
                      placeholder="Enter Diagnosis"
                      error={errors.diagnosis?.message}
                      value={field.value}
                      onChange={(delta) => field.onChange(delta)}
                    />
                  )}
                />
              </div>
            </div>
          </div>

          {/* SECTION 5: Assignment */}
          <div>
            <h2 className="mb-4 flex items-center border-b pb-2 text-lg font-bold text-gray-800">
              <span className="mr-2 text-blue-600">*</span> Assignment
            </h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
              <Controller
                control={control}
                name="serviceAdvisor"
                render={({ field: { value, onChange } }) => (
                  <Listbox
                    data={advisorOptions}
                    value={advisorOptions.find((o) => o.id === value) || null}
                    onChange={(item) => onChange(item.id)}
                    label="Service Advisor"
                    placeholder="Select Advisor"
                    displayField="label"
                    error={errors.serviceAdvisor?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="supervision"
                render={({ field: { value, onChange } }) => (
                  <Listbox
                    data={supervisorOptions}
                    value={
                      supervisorOptions.find((o) => o.id === value) || null
                    }
                    onChange={(item) => onChange(item.id)}
                    label="Supervision"
                    placeholder="Select Supervisor"
                    displayField="label"
                    error={errors.supervision?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="priority"
                render={({ field: { value, onChange } }) => (
                  <Listbox
                    data={priorityOptions}
                    value={priorityOptions.find((o) => o.id === value) || null}
                    onChange={(item) => onChange(item.id)}
                    label="Priority"
                    placeholder="Select Priority"
                    displayField="label"
                    error={errors.priority?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="expectedDeliveryDate"
                render={({ field: { value, onChange } }) => (
                  <DatePicker
                    label="Expected Delivery Date"
                    value={value}
                    onChange={(selectedDates: Date[]) => {
                      const picked = selectedDates?.[0];
                      onChange(
                        picked ? picked.toISOString().split("T")[0] : "",
                      );
                    }}
                    placeholder="Select Date"
                    error={errors.expectedDeliveryDate?.message}
                  />
                )}
              />
            </div>
          </div>

          {/* Footer */}
          <div className="dark:border-dark-500 mt-6 flex justify-end gap-3 border-t border-gray-200 pt-6">
            <Button
              type="button"
              onClick={() => navigate("/service-master")}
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
