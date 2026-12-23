import {
  Dialog,
  DialogPanel,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/solid";
import {
  CheckIcon,
  PencilSquareIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { Fragment, useEffect, useState } from "react";
import { Button, Input } from "@/components/ui";
import { Combobox } from "@/components/shared/form/StyledCombobox";
import { toasterrormsg } from "@/ApiHelper";

export interface SetChildRow {
  itemId: string;
  qty: number;
}
interface Opt {
  id: string;
  name: string;
}
interface Props {
  isOpen: boolean;
  close: () => void;
  options: Opt[];
  loading: boolean;
  value: SetChildRow[];
  onSave: (rows: SetChildRow[]) => void;
}

export function SetItemsDrawer({
  isOpen,
  close,
  options,
  loading,
  value,
  onSave,
}: Props) {
  const [rows, setRows] = useState<SetChildRow[]>([]);
  const [item, setItem] = useState<Opt | null>(null);
  const [qty, setQty] = useState("1");

  useEffect(() => {
    if (isOpen) {
      setRows(value || []);
      setItem(null);
      setQty("1");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const available = options.filter((o) => !rows.some((r) => r.itemId === o.id));
  const nameOf = (id: string) => options.find((o) => o.id === id)?.name || id;

  const add = () => {
    if (!item) return toasterrormsg("Please select an item");
    if (!(Number(qty) > 0)) return toasterrormsg("Enter qty greater than 0");
    setRows((p) => [...p, { itemId: item.id, qty: Number(qty) }]);
    setItem(null);
    setQty("1");
  };

  const edit = (itemId: string) => {
    const row = rows.find((r) => r.itemId === itemId);
    if (!row) return;
    setRows((p) => p.filter((r) => r.itemId !== itemId));
    setItem(options.find((o) => o.id === itemId) || null);
    setQty(String(row.qty));
  };

  const remove = (itemId: string) =>
    setRows((p) => p.filter((r) => r.itemId !== itemId));

  const save = () => {
    onSave(rows);
    close();
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-100" onClose={close}>
        <TransitionChild
          as="div"
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
          className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm"
        />
        <TransitionChild
          as={DialogPanel}
          enter="ease-out transform-gpu transition-transform duration-200"
          enterFrom="translate-x-full"
          enterTo="translate-x-0"
          leave="ease-in transform-gpu transition-transform duration-200"
          leaveFrom="translate-x-0"
          leaveTo="translate-x-full"
          className="dark:bg-dark-700 fixed top-0 right-0 flex h-full w-full max-w-4xl flex-col bg-white"
        >
          <div className="bg-primary-600 flex items-center justify-between px-5 py-4">
            <h3 className="text-lg font-semibold text-white">Set Items</h3>
            <Button
              onClick={close}
              variant="flat"
              isIcon
              className="size-6 rounded-full text-white"
            >
              <XMarkIcon className="size-4.5" />
            </Button>
          </div>

          <div className="grow overflow-y-auto p-5">
            <div className="mb-5 flex items-end gap-3">
              <div className="min-w-0 flex-1">
                <Combobox
                  data={available}
                  displayField="name"
                  value={item}
                  onChange={(i: any) => setItem(i)}
                  label="Select Item"
                  placeholder={loading ? "Loading..." : "Search item"}
                  searchFields={["name"]}
                />
              </div>
              <div className="w-24">
                <Input
                  label="Qty"
                  type="number"
                  min="0"
                  step="any"
                  value={qty}
                  className="text-right"
                  onChange={(e) => setQty(e.target.value)}
                />
              </div>
              <Button
                type="button"
                color="primary"
                onClick={add}
                title="Add"
                className="h-10 w-10 shrink-0 p-0"
              >
                <CheckIcon className="size-5" />
              </Button>
            </div>

            {rows.length > 0 ? (
              <div className="dark:border-dark-500 max-h-170 overflow-y-auto rounded-md border border-gray-200">
                <table className="w-full border-collapse text-sm [&_td]:border [&_td]:border-gray-200 [&_td]:px-3 [&_td]:py-2 [&_th]:border [&_th]:border-gray-200 [&_th]:px-3 [&_th]:py-2">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-gray-100 text-left dark:bg-gray-700">
                      <th>#</th>
                      <th>Item</th>
                      <th className="text-right">Qty</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={r.itemId}>
                        <td>{i + 1}</td>
                        <td>{nameOf(r.itemId)}</td>
                        <td className="text-right">{r.qty}</td>
                        <td className="text-center">
                          <div className="flex items-center justify-center gap-3">
                            <button
                              type="button"
                              onClick={() => edit(r.itemId)}
                              title="Edit"
                              className="text-primary-600"
                            >
                              <PencilSquareIcon className="size-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => remove(r.itemId)}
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
            ) : (
              <p className="text-sm text-gray-500">No items added yet.</p>
            )}
          </div>

          <div className="dark:border-dark-500 flex justify-end gap-3 border-t border-gray-200 px-5 py-4">
            <Button type="button" onClick={close}>
              Cancel
            </Button>
            <Button type="button" color="primary" onClick={save}>
              Save Items
            </Button>
          </div>
        </TransitionChild>
      </Dialog>
    </Transition>
  );
}
