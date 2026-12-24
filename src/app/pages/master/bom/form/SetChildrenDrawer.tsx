import { useEffect, useState } from "react";
import { Button, Input } from "@/components/ui";
import { Get, toasterrormsg } from "@/ApiHelper";

export default function SetChildrenDrawer({
  parentItem,
  existingCodes = [],
  onClose,
  onSave,
}: any) {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!parentItem) return;
    let cancelled = false;
    setRows([]);
    setLoading(true);

    (async () => {
      try {
        const res = await Get(
          `master/itemmaster/set-children/${parentItem.itemId}`,
          {},
          false,
        );
        if (cancelled) return;
        const used = existingCodes.map((c: string) => String(c).toLowerCase());
        setRows(
          (res?.data?.data || []).map((r: any) => {
            const disabled = used.includes(String(r.itemCode).toLowerCase());
            const unitWeight = Number(r.unitWeight) || 0;

            // 👇 BOM form jaisa: agar item master me weight hai to read-only
            const weightReadOnly = unitWeight > 0;

            return {
              ...r,
              qty: "", // Qty khali
              unitWeight,
              baseWeight: unitWeight > 0 ? String(unitWeight) : "",
              weightReadOnly,
              thickness: r.thickness != null ? String(r.thickness) : "",
              length: r.length != null ? String(r.length) : "",
              width: r.width != null ? String(r.width) : "",
              // Weight prefill (unitWeight × 1)
              weight: unitWeight > 0 ? unitWeight.toFixed(3) : "",
              disabled,
              checked: !disabled,
            };
          }),
        );
      } catch {
        if (!cancelled) toasterrormsg("Failed to load set items");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [parentItem]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!parentItem) return null;

  const enabled = rows.filter((r) => !r.disabled);
  const selected = enabled.filter((r) => r.checked);
  const allChecked = enabled.length > 0 && selected.length === enabled.length;

  const toggle = (itemId: number | null, checked: boolean) =>
    setRows((prev) =>
      prev.map((r) =>
        !r.disabled && (itemId === null || r.itemId === itemId)
          ? { ...r, checked }
          : r,
      ),
    );

  // 👇 BOM form jaisa updateRow
 const updateRow = (
  itemId: number,
  field: "thickness" | "length" | "width" | "qty" | "weight",
  value: string,
) => {
  setRows((prev) =>
    prev.map((r) => {
      if (r.itemId !== itemId || r.disabled) return r;

      const next: any = { ...r, [field]: value };

      if (field === "qty") {
        const qty = Number(value) || 0;
        next.qty = value;

        // Qty change → weight = baseWeight × qty (dono cases)
        const base = parseFloat(r.baseWeight || "");
        if (!isNaN(base) && qty > 0) {
          next.weight = (base * qty).toFixed(3);
        } else if (r.weightReadOnly) {
          next.weight = "";
        }
      }

      if (field === "weight") {
        // Manual weight → baseWeight update (per-unit)
        const enteredWeight = parseFloat(value || "");
        const currentQty = parseFloat(r.qty || "");
        if (isNaN(enteredWeight)) {
          next.baseWeight = "";
        } else if (!isNaN(currentQty) && currentQty > 0) {
          next.baseWeight = (enteredWeight / currentQty).toString();
        } else {
          next.baseWeight = value;
        }
      }

      return next;
    }),
  );
};

  return (
    <>
      <div className="fixed inset-0 z-99 bg-black/40" onClick={onClose} />
      <div className="fixed top-0 right-0 z-100 flex h-full w-full flex-col bg-white shadow-2xl lg:w-[75%] dark:bg-gray-800">
        <div className="bg-primary-600 px-5 py-4 text-base font-bold text-white">
          Set Items: {parentItem.itemName}
        </div>

        <div className="flex-1 overflow-auto p-5">
          {loading ? (
            <p className="text-sm text-gray-500">Loading...</p>
          ) : (
            <table className="w-full border text-sm dark:border-gray-600">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="border p-2">
                    <input
                      type="checkbox"
                      checked={allChecked}
                      onChange={(e) => toggle(null, e.target.checked)}
                    />
                  </th>
                  <th className="border p-2 text-left">Item Code</th>
                  <th className="border p-2 text-left">Item Name</th>
                  <th className="border p-2 text-left">Qty</th>
                  <th className="border p-2 text-left">Thickness (mm)</th>
                  <th className="border p-2 text-left">Length (mm)</th>
                  <th className="border p-2 text-left">Width (mm)</th>
                  <th className="border p-2 text-left">Weight (kg)</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.itemId} className={r.disabled ? "opacity-50" : ""}>
                    <td className="border p-2 text-center">
                      <input
                        type="checkbox"
                        checked={r.checked}
                        disabled={r.disabled}
                        onChange={(e) => toggle(r.itemId, e.target.checked)}
                      />
                    </td>
                    <td className="border p-2">{r.itemCode}</td>
                    <td className="border p-2">{r.itemName}</td>
                    <td className="border p-2">
                      <Input
                        type="number"
                        step="any"
                        min="0"
                        value={r.qty}
                        disabled={r.disabled}
                        onChange={(e) =>
                          updateRow(r.itemId, "qty", e.target.value)
                        }
                        className="h-8 w-20 text-right"
                      />
                    </td>
                    <td className="border p-2">
                      <Input
                        type="number"
                        step="any"
                        value={r.thickness}
                        disabled={r.disabled}
                        onChange={(e) =>
                          updateRow(r.itemId, "thickness", e.target.value)
                        }
                        className="h-8 w-24"
                      />
                    </td>
                    <td className="border p-2">
                      <Input
                        type="number"
                        step="any"
                        value={r.length}
                        disabled={r.disabled}
                        onChange={(e) =>
                          updateRow(r.itemId, "length", e.target.value)
                        }
                        className="h-8 w-24"
                      />
                    </td>
                    <td className="border p-2">
                      <Input
                        type="number"
                        step="any"
                        value={r.width}
                        disabled={r.disabled}
                        onChange={(e) =>
                          updateRow(r.itemId, "width", e.target.value)
                        }
                        className="h-8 w-24"
                      />
                    </td>
                    <td className="border p-2">
                      <Input
                        type="number"
                        step="any"
                        value={r.weight}
                        readOnly={r.weightReadOnly} // 👈 BOM form jaisa
                        disabled={r.disabled}
                        onChange={
                          r.weightReadOnly
                            ? undefined
                            : (e) =>
                                updateRow(r.itemId, "weight", e.target.value)
                        }
                        placeholder={
                          r.weightReadOnly ? "Auto calculated" : "Enter weight"
                        }
                        className={
                          r.weightReadOnly
                            ? "dark:bg-dark-700/50 h-8 w-24 cursor-not-allowed bg-gray-50"
                            : "h-8 w-24"
                        }
                      />
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={8} className="p-4 text-center text-gray-500">
                      No set items found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t p-4 dark:border-gray-700">
          <Button variant="outlined" onClick={onClose}>
            Cancel
          </Button>
          <Button
            color="primary"
            disabled={selected.length === 0}
            onClick={() => {
              const payload = selected.map((r: any) => {
                const qty =
                  r.qty !== "" && Number(r.qty) > 0 ? Number(r.qty) : 1;
                const weight =
                  r.weight !== "" && !isNaN(Number(r.weight))
                    ? Number(r.weight)
                    : r.unitWeight * qty;

                return {
                  ...r,
                  qty,
                  weight: weight.toFixed(3),
                };
              });
              onSave(payload);
              onClose();
            }}
          >
            Save
          </Button>
        </div>
      </div>
    </>
  );
}