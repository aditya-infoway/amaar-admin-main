import { useEffect, useMemo } from "react";
import { useDropzone, FileRejection } from "react-dropzone";
import { CloudArrowUpIcon } from "@heroicons/react/24/solid";
import { X } from "lucide-react";
import { RiFilePdfFill } from "react-icons/ri";
import clsx from "clsx";
import { toast } from "sonner";
// import type { ComponentProps } from "react";
import { Button, Upload } from "@/components/ui";

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

interface PaymentProofDropzoneProps {
  file: File | null;
  onChange: (file: File | null) => void;
  error?: string;
  /** Edit mode me pehle se saved proof ka URL (optional) */
  existingUrl?: string | null;
  label?: string;
}

const PaymentProofDropzone = ({
  file,
  onChange,
  error,
  existingUrl,
  label = "Payment Proof",
}: PaymentProofDropzoneProps) => {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    multiple: false,
    maxSize: MAX_SIZE,
    accept: {
      "image/png": [".png"],
      "image/jpeg": [".jpg", ".jpeg"],
      "application/pdf": [".pdf"],
    },
    onDrop: (accepted: File[]) => {
      if (accepted.length > 0) onChange(accepted[0]);
    },
    onDropRejected: (rejections: FileRejection[]) => {
      const code = rejections[0]?.errors[0]?.code;
      if (code === "file-too-large") {
        toast.error("File size 5 MB se zyada nahi honi chahiye");
      } else if (code === "file-invalid-type") {
        toast.error("Sirf PNG, JPG, JPEG ya PDF file upload kar sakte ho");
      } else if (code === "too-many-files") {
        toast.error("Ek hi file upload kar sakte ho");
      } else {
        toast.error("File upload nahi ho paayi");
      }
    },
  });
const { onChange: _onChange, ...rootProps } = getRootProps();
  const isImage = !!file && file.type.startsWith("image/");
  const isPdf = !!file && file.type === "application/pdf";

  // Image preview URL (cleanup ke saath)
  const previewUrl = useMemo(
    () => (file && isImage ? URL.createObjectURL(file) : null),
    [file, isImage],
  );

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  return (
    <div>
      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
      </p>
      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
        You can upload .png, .jpg, .jpeg and .pdf files (max 5 MB).
      </p>

<Upload
  inputProps={getInputProps() as any}
  {...(rootProps as any)}
>
        {({ ...props }) => (
          <Button
            {...props}
            unstyled
            className={clsx(
              "mt-3 w-full shrink-0 flex-col rounded-lg border-2 border-dashed py-8",
              error
                ? "border-red-500"
                : isDragActive
                  ? "border-primary-600 dark:border-primary-500"
                  : "dark:border-dark-450 border-gray-300",
            )}
          >
            <CloudArrowUpIcon className="size-10" />
            <span
              className={clsx(
                "pointer-events-none mt-2 text-sm",
                isDragActive
                  ? "text-primary-600 dark:text-primary-400"
                  : "dark:text-dark-200 text-gray-600",
              )}
            >
              <span className="text-primary-600 dark:text-primary-400">
                Browse
              </span>
              <span> or drop your file here</span>
            </span>
          </Button>
        )}
      </Upload>

      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}

      {/* Newly selected file */}
      {file && (
        <div className="dark:border-dark-500 dark:bg-dark-600 mt-4 flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
          <div className="dark:bg-dark-700 flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md bg-white">
            {isImage && previewUrl ? (
              <img
                src={previewUrl}
                alt={file.name}
                className="size-full object-cover"
              />
            ) : (
              isPdf && <RiFilePdfFill className="text-2xl text-red-500" />
            )}
          </div>

          <div className="min-w-0 grow">
            <p className="truncate text-sm font-medium text-gray-800 dark:text-gray-100">
              {file.name}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {formatSize(file.size)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onChange(null)}
            className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-500 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-white/10"
            aria-label="Remove file"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* Edit mode: already saved proof (jab tak nayi file select nahi ki) */}
      {!file && existingUrl && (
        <a
          href={existingUrl}
          target="_blank"
          rel="noreferrer"
          className="text-primary-600 dark:text-primary-400 mt-3 inline-block text-sm underline"
        >
          View uploaded proof
        </a>
      )}
    </div>
  );
};

export { PaymentProofDropzone };