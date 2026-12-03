import {
  Dialog,
  DialogPanel,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/solid";
import { Controller, useForm } from "react-hook-form";
import { Fragment, useState } from "react";

import { Listbox } from "@/components/shared/form/StyledListbox";
import { Button, Input } from "@/components/ui";
import { Get } from "@/ApiHelper";
import { statusOptions } from "../shared/constants";
import { Uom, emptyUom } from "./data";

interface UomDrawerProps {
  isOpen: boolean;
  close: () => void;
  uom: Uom | null;
  onSave: (uom: Uom) => void;
}

export function UomDrawer({ isOpen, close, uom, onSave }: UomDrawerProps) {
  const isEdit = Boolean(uom?.id);
  const [checking, setChecking] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<Uom>({
    values: uom || emptyUom(),
  });

  const handleClose = () => {
    reset();
    clearErrors();
    close();
  };

  // UOM name unique hai ya nahi check karo
  const checkNameUnique = async (name: string) => {
    if (!name) return true;
    setChecking(true);
    try {
      const response = await Get("master/uom/list", {}, false); // apni UOM list API lagao
      if (response.data?.success) {
        const allItems: any[] = response.data.data || [];
        const isTaken = allItems.some(
          (item) =>
            item.uomName?.trim().toLowerCase() === name.trim().toLowerCase() &&
            String(item.uomId) !== String(uom?.id || ""),
        );
        return !isTaken;
      }
      return true;
    } catch (error) {
      return true; // client check fail ho to server validate karega
    } finally {
      setChecking(false);
    }
  };

  const onSubmit = async (data: Uom) => {
    const isUnique = await checkNameUnique(data.uomName);

    if (!isUnique) {
      setError("uomName", {
        type: "manual",
        message: "Unit / UOM already exists. Please enter a different name.",
      });
      return;
    }

    onSave({ ...data, id: uom?.id || "" });
    handleClose();
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-100" onClose={handleClose}>
        <TransitionChild
          as="div"
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
          className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm transition-opacity dark:bg-black/40"
        />

        <TransitionChild
          as={DialogPanel}
          enter="ease-out transform-gpu transition-transform duration-200"
          enterFrom="translate-x-full"
          enterTo="translate-x-0"
          leave="ease-in transform-gpu transition-transform duration-200"
          leaveFrom="translate-x-0"
          leaveTo="translate-x-full"
          className="dark:bg-dark-700 fixed top-0 right-0 flex h-full w-full max-w-md transform-gpu flex-col bg-white transition-transform duration-200"
        >
          {/* Header */}
          <div className="dark:border-dark-500 bg-primary-600 flex items-center justify-between border-b border-gray-200 px-4 py-4 sm:px-5">
            <h3 className="dark:text-dark-50 text-lg font-semibold text-white">
              {isEdit ? "Edit Unit / UOM" : "Create Unit / UOM"}
            </h3>
            <Button
              onClick={handleClose}
              variant="flat"
              isIcon
              className="size-6 rounded-full text-white"
            >
              <XMarkIcon className="size-4.5" />
            </Button>
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex grow flex-col overflow-hidden"
          >
            <div className="hide-scrollbar grow space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
              {/* Unit / UOM Name */}
              <Input
                {...register("uomName", {
                  required: "Unit / UOM name is required",
                  onChange: () => clearErrors("uomName"),
                })}
                label="Unit / UOM Name"
                placeholder="Enter unit / UOM name"
                error={errors.uomName?.message}
                disabled={checking}
              />

              {/* Status */}
              <Controller
                control={control}
                name="status"
                rules={{ required: "Status is required" }}
                render={({ field: { value, onChange, ...rest } }) => (
                  <Listbox
                    data={statusOptions}
                    value={
                      statusOptions.find((item) => item.id === value) || null
                    }
                    onChange={(item) => onChange(item.id)}
                    label="Status"
                    placeholder="Select status"
                    displayField="label"
                    error={errors.status?.message}
                    {...rest}
                  />
                )}
              />
            </div>

            {/* Footer */}
            <div className="dark:border-dark-500 flex justify-end gap-3 border-t border-gray-200 px-4 py-4 sm:px-5">
              <Button type="button" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="submit" color="primary" disabled={checking}>
                {checking ? "Checking..." : isEdit ? "Update" : "Create"}
              </Button>
            </div>
          </form>
        </TransitionChild>
      </Dialog>
    </Transition>
  );
}