// InspectionForm.tsx
import { useEffect, useState } from "react";
import { Controller, useForm, Resolver } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useNavigate, useParams } from "react-router";
import { Page } from "@/components/shared/Page";
import { Button, Input } from "@/components/ui";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import { DatePicker } from "@/components/shared/form/Datepicker";
import { Get, Post, Put, toastsuccessmsg, toasterrormsg } from "@/ApiHelper";
import { ArrowLeftIcon, XMarkIcon } from "@heroicons/react/24/solid";
import { useDropzone } from "react-dropzone";
import { CloudArrowUpIcon } from "@heroicons/react/24/solid";
import clsx from "clsx";
import { Upload } from "@/components/ui";
import { FileItem } from "@/components/shared/form/FileItem";
import { conditionOptions, conditionFields, yesNoOptions } from "./data";

const LIST_PATH = "/service-master/inspection-register";

const inspectionApi = {
  create: (payload: any) => Post("inspection/create", payload, true),
  update: (payload: any) => Put("inspection/update", payload, true),
  getById: (id: string) => Get(`inspection/${id}`, {}, false),
};

// TODO: API se laao

interface InspectionFormValues {
  inspectionNo: string;
  gatePassNo: string;
  inspectionDate: string;
  inspectionTime: string;
  customerName: string;
  vehicleNumber: string;
  vehicleModel: string;
  kmReading: string;
  engine: string;
  gearbox: string;
  brake: string;
  hydraulicSystem: string;
  suspension: string;
  electricalSystem: string;
  tyre: string;
  bodyChassis: string;
  oilLeakage: string;
  existingDamage: string;
  inspectionRemarks: string;
}

const schema = yup.object({
  inspectionNo: yup.string().notRequired(),
  gatePassNo: yup.string().required("Gate Pass No. is required"),
  inspectionDate: yup.string().required("Inspection Date is required"),
  inspectionTime: yup.string().required("Inspection Time is required"),
  customerName: yup.string().required("Customer Name is required"),
  vehicleNumber: yup.string().required("Vehicle Number is required"),
  vehicleModel: yup.string().notRequired(),
  kmReading: yup.string().notRequired(),
  engine: yup.string().notRequired(),
  gearbox: yup.string().notRequired(),
  brake: yup.string().notRequired(),
  hydraulicSystem: yup.string().notRequired(),
  suspension: yup.string().notRequired(),
  electricalSystem: yup.string().notRequired(),
  tyre: yup.string().notRequired(),
  bodyChassis: yup.string().notRequired(),
  oilLeakage: yup.string().notRequired(),
  existingDamage: yup.string().notRequired(),
  inspectionRemarks: yup.string().notRequired(),
});

const emptyFormValues: InspectionFormValues = {
  inspectionNo: "",
  gatePassNo: "",
  inspectionDate: "",
  inspectionTime: "",
  customerName: "",
  vehicleNumber: "",
  vehicleModel: "",
  kmReading: "",
  engine: "",
  gearbox: "",
  brake: "",
  hydraulicSystem: "",
  suspension: "",
  electricalSystem: "",
  tyre: "",
  bodyChassis: "",
  oilLeakage: "",
  existingDamage: "",
  inspectionRemarks: "",
};

const textareaCls =
  "dark:bg-dark-800 dark:border-dark-500 dark:text-dark-100 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-primary-500";
const RequiredLabel = ({ children }: { children: React.ReactNode }) => (
  <>
    {children} <span className="text-red-500">*</span>
  </>
);
const PhotoDropzone = ({
  files,
  savedPhotos = [],
  onAdd,
  onRemove,
  onRemoveSaved,
}: {
  files: File[];
  savedPhotos?: string[];
  onAdd: (files: File[]) => void;
  onRemove: (index: number) => void;
  onRemoveSaved?: (src: string) => void;
}) => {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (accepted) => onAdd(accepted),
    accept: { "image/*": [".png", ".jpeg", ".jpg"] },
  });

  return (
    <div>
      <p className="mt-1 text-xs">
        You can upload .png, .jpg and .jpeg file formats.
      </p>
      {savedPhotos.length > 0 && (
        <div className="mt-3">
          <p className="mb-2 text-xs font-medium text-gray-600">Saved Photos</p>
          <div className="flex flex-row gap-4 overflow-x-auto pt-2 pb-2">
            {savedPhotos.map((src, i) => (
              <div key={`${src}-${i}`} className="relative h-24 w-24 shrink-0">
                <a href={src} target="_blank" rel="noreferrer">
                  <img
                    src={src}
                    alt={`Inspection photo ${i + 1}`}
                    className="h-24 w-24 rounded-md border object-cover hover:opacity-80"
                  />
                </a>
                {onRemoveSaved && (
                  <button
                    type="button"
                    onClick={() => onRemoveSaved(src)}
                    className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white shadow hover:bg-red-700"
                    title="Remove photo"
                  >
                    <XMarkIcon className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      <div
        {...getRootProps()}
        className={clsx(
          "mt-3 flex w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed py-8",
          isDragActive
            ? "border-primary-600 dark:border-primary-500"
            : "dark:border-dark-450 border-gray-300",
        )}
      >
        <input {...getInputProps()} />
        <CloudArrowUpIcon className="size-10" />
        <span
          className={clsx(
            "pointer-events-none mt-2",
            isDragActive
              ? "text-primary-600 dark:text-primary-400"
              : "dark:text-dark-200 text-gray-600",
          )}
        >
          <span className="text-primary-600 dark:text-primary-400">Browse</span>
          <span> or drop your files here</span>
        </span>
      </div>

      {files.length > 0 && (
        <div className="mt-4 flex flex-row gap-4 overflow-x-auto pb-2">
          {files.map((file, index) => (
            <div key={`${file.name}-${index}`} className="w-64 shrink-0">
              <FileItem handleRemove={() => onRemove(index)} file={file} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
export function InspectionForm() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const [submitting, setSubmitting] = useState(false);
  const [photos, setPhotos] = useState<File[]>([]);
  const [gatePassOptions, setGatePassOptions] = useState<
    { id: string; label: string; vehicleNumber?: string }[]
  >([]);
  const [existingPhotos, setExistingPhotos] = useState<string[]>([]);
  const [removedPhotos, setRemovedPhotos] = useState<string[]>([]);
  useEffect(() => {
    (async () => {
      try {
        const financialYearId = localStorage.getItem("financialYearId") || "";
        const res = await Get(
          "inspection/gate-pass-options",
          { financialYearId },
          false,
        );
        if (res?.data?.success) setGatePassOptions(res.data.data || []);
      } catch (error) {
        // dropdown khali rahega
      }
    })();
  }, []);

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors },
  } = useForm<InspectionFormValues>({
    defaultValues: emptyFormValues,
    resolver: yupResolver(schema) as Resolver<InspectionFormValues>,
  });

  // Create form khulte hi next Inspection No (preview)
  // Create form khulte hi next Inspection No (preview)
  useEffect(() => {
    if (isEdit) return;
    (async () => {
      try {
        const financialYearId = localStorage.getItem("financialYearId") || "";
        if (!financialYearId) return;
        const res = await Get("inspection/next-no", { financialYearId }, false);
        if (res?.data?.success) {
          setValue("inspectionNo", res.data.data?.inspectionNo || "");
        }
      } catch (error) {
        // preview na aaye to bhi save chalega
      }
    })();
  }, [isEdit, setValue]);

  // Edit mode: existing record load
  useEffect(() => {
    if (!isEdit || !id) return;
    (async () => {
      try {
        const res = await inspectionApi.getById(id);
        const data = res?.data?.data || res?.data;
        if (data) {
          // Purana combined "inspectionDateTime" aaye to date/time me tod do
          let inspectionDate = data.inspectionDate || "";
          let inspectionTime = data.inspectionTime || "";
          if (!inspectionDate && data.inspectionDateTime) {
            const [d, t] = String(data.inspectionDateTime).split(/[T ]/);
            inspectionDate = d || "";
            inspectionTime = (t || "").slice(0, 5);
          }

          // photos array form me nahi jaana chahiye
          // photos array form me nahi jaana chahiye, alag state me rakho
          const { inspectionPhotos: savedPhotos, ...rest } = data;
          setExistingPhotos(Array.isArray(savedPhotos) ? savedPhotos : []);
          reset({
            ...emptyFormValues,
            ...rest,
            inspectionDate,
            inspectionTime,
          });
        }
      } catch {
        toasterrormsg("Failed to load inspection details");
      }
    })();
  }, [id, isEdit, reset]);

  const onSubmit = async (data: InspectionFormValues) => {
    try {
      setSubmitting(true);

      // sirf form ki fields (backend ka extra data hata do)
      const clean = Object.fromEntries(
        Object.keys(emptyFormValues).map((k) => [k, (data as any)[k]]),
      ) as Record<string, any>;
      delete clean.inspectionNo; // backend khud generate karta hai
      delete clean.inspectionPhotos;
      delete clean.inspectionId;

      const fd = new FormData();
      Object.entries(clean).forEach(([k, v]) =>
        fd.append(k, (v as string) ?? ""),
      );
      photos.forEach((f) => fd.append("inspectionPhotos", f));

      if (isEdit && id) {
        fd.append("inspectionId", id);
        fd.append("removePhotos", JSON.stringify(removedPhotos));
      } else {
        fd.append(
          "financialYearId",
          localStorage.getItem("financialYearId") || "",
        );
        fd.append("createdBy", localStorage.getItem("companyId") || "");
        fd.append("createdType", "Super Admin");
      }

      const res = isEdit
        ? await inspectionApi.update(fd)
        : await inspectionApi.create(fd);

      if (res?.data?.success === false) {
        toasterrormsg(res.data.message || "Something went wrong.");
        return;
      }
      toastsuccessmsg(
        `Inspection ${isEdit ? "updated" : "created"} successfully`,
      );
      navigate(LIST_PATH);
    } catch (err) {
      toasterrormsg("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const sectionTitle =
    "mb-4 flex items-center border-b pb-2 text-lg font-bold text-gray-800";

  return (
    <Page title={isEdit ? "Edit Inspection" : "Create Inspection"}>
      <div className="transition-content w-full pb-5">
        <div className="mb-6 flex items-center justify-between p-6 pb-0">
          <h1 className="text-primary text-2xl font-bold underline underline-offset-4">
            {isEdit ? "Edit Inspection" : "Create Inspection"}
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
          {/* Inspection Details */}
          <div>
            <h2 className={sectionTitle}>Inspection Details</h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <Input
                {...register("inspectionNo")}
                label="Inspection No."
                placeholder="Auto generated"
                readOnly
                disabled
              />

              <Controller
                control={control}
                name="gatePassNo"
                render={({ field: { value, onChange } }) => (
                  <Combobox
                    data={gatePassOptions}
                    value={
                      gatePassOptions.find((o) => o.label === value) || null
                    }
                    onChange={(
                      item: {
                        id: string;
                        label: string;
                        vehicleNumber?: string;
                      } | null,
                    ) => {
                      onChange(item?.label || "");
                      if (item?.vehicleNumber)
                        setValue("vehicleNumber", item.vehicleNumber);
                    }}
                    label={
                      <>
                        Gate Pass No. <span className="text-red-500">*</span>
                      </>
                    }
                    placeholder="Select Gate Pass No."
                    displayField="label"
                    searchFields={["label"]}
                    error={errors.gatePassNo?.message}
                  />
                )}
              />

              <Controller
                control={control}
                name="inspectionDate"
                render={({ field: { value, onChange } }) => (
                  <DatePicker
                    label={<RequiredLabel>Inspection Date</RequiredLabel>}
                    placeholder="Choose date..."
                    value={value}
                    onChange={(_dates, dateStr) => onChange(dateStr)}
                    error={errors.inspectionDate?.message}
                  />
                )}
              />

              <Controller
                control={control}
                name="inspectionTime"
                render={({ field: { value, onChange } }) => (
                  <DatePicker
                    label={<RequiredLabel>Inspection Time</RequiredLabel>}
                    placeholder="Choose time..."
                    value={value}
                    onChange={(_dates, timeStr) => onChange(timeStr)}
                    options={{
                      enableTime: true,
                      noCalendar: true,
                      dateFormat: "H:i",
                      time_24hr: true,
                    }}
                    error={errors.inspectionTime?.message}
                  />
                )}
              />

              <Input
                {...register("customerName")}
                label={<RequiredLabel>Customer Name</RequiredLabel>}
                placeholder="Enter customer name"
                error={errors.customerName?.message}
              />
            </div>
          </div>

          {/* Vehicle Details */}
          <div>
            <h2 className={sectionTitle}>Vehicle Details</h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <Input
                {...register("vehicleNumber")}
                label={<RequiredLabel>Vehicle Number</RequiredLabel>}
                placeholder="Enter Vehicle Number"
                error={errors.vehicleNumber?.message}
              />
              <Input
                {...register("vehicleModel")}
                label="Vehicle Model"
                placeholder="Enter Vehicle Model"
                error={errors.vehicleModel?.message}
              />
              <Input
                {...register("kmReading")}
                label="KM Reading"
                placeholder="Enter KM Reading"
                error={errors.kmReading?.message}
              />
            </div>
          </div>

          {/* Condition checks */}
          <div>
            <h2 className={sectionTitle}>Vehicle Inspection</h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
              {conditionFields.map(({ name, label }) => (
                <Controller
                  key={name}
                  control={control}
                  name={name}
                  render={({ field: { value, onChange } }) => (
                    <Combobox
                      data={conditionOptions}
                      value={
                        conditionOptions.find((o) => o.id === value) || null
                      }
                      onChange={(item: { id: string } | null) =>
                        onChange(item?.id || "")
                      }
                      label={label}
                      placeholder="Select"
                      displayField="label"
                      searchFields={["label"]}
                      error={errors[name]?.message}
                    />
                  )}
                />
              ))}
              <Controller
                control={control}
                name="oilLeakage"
                render={({ field: { value, onChange } }) => (
                  <Combobox
                    data={yesNoOptions}
                    value={yesNoOptions.find((o) => o.id === value) || null}
                    onChange={(item: { id: string } | null) =>
                      onChange(item?.id || "")
                    }
                    label="Oil Leakage"
                    placeholder="Select"
                    displayField="label"
                    searchFields={["label"]}
                    error={errors.oilLeakage?.message}
                  />
                )}
              />
            </div>
          </div>

          {/* Damage, photos, remarks */}
          <div>
            <h2 className={sectionTitle}>Damage, Photos & Remarks</h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="dark:text-dark-100 mb-1 block text-sm font-medium text-gray-700">
                  Existing Damage
                </label>
                <textarea
                  {...register("existingDamage")}
                  rows={3}
                  className={textareaCls}
                  placeholder="Enter existing damage"
                />
              </div>

              <div className="md:col-span-2">
                <div className="md:col-span-2">
                  <label className="dark:text-dark-100 mb-1 block text-sm font-medium text-gray-700">
                    Inspection Photos
                  </label>
                  <PhotoDropzone
                    files={photos}
                    savedPhotos={existingPhotos}
                    onAdd={(f) => setPhotos((prev) => [...prev, ...f])}
                    onRemove={(i) =>
                      setPhotos((p) => p.filter((_, idx) => idx !== i))
                    }
                    onRemoveSaved={(src) => {
                      setExistingPhotos((prev) =>
                        prev.filter((p) => p !== src),
                      );
                      setRemovedPhotos((prev) => [...prev, src]);
                    }}
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="dark:text-dark-100 mb-1 block text-sm font-medium text-gray-700">
                  Inspection Remarks
                </label>
                <textarea
                  {...register("inspectionRemarks")}
                  rows={3}
                  className={textareaCls}
                  placeholder="Enter inspection remarks"
                />
              </div>
            </div>
          </div>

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
