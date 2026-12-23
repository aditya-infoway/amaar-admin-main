import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { Get, toasterrormsg } from "@/ApiHelper";

export default function SetChildrenDrawer({ parentItem, existingCodes = [], onClose, onSave }: any) {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!parentItem) return;
    let cancelled = false;
    setRows([]);
    setLoading(true);

    (async () => {
      try {
        const res = await Get(`master/itemmaster/set-children/${parentItem.itemId}`, {}, false);
        if (cancelled) return;
        const used = existingCodes.map((c: string) => String(c).toLowerCase());
        setRows(
          (res?.data?.data || []).map((r: any) => {
            const disabled = used.includes(String(r.itemCode).toLowerCase());
            return { ...r, weight: r.unitWeight * r.qty, disabled, checked: !disabled };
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
        !r.disabled && (itemId === null || r.itemId === itemId) ? { ...r, checked } : r,
      ),
    );

  return (
    <>
      <div className="fixed inset-0 z-[99] bg-black/40" onClick={onClose} />
      <div className="fixed top-0 right-0 z-[100] flex h-full w-full flex-col bg-white shadow-2xl lg:w-[70%] dark:bg-gray-800">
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
                    <input type="checkbox" checked={allChecked}
                      onChange={(e) => toggle(null, e.target.checked)} />
                  </th>
                  {["Item Code", "Item Name", "Qty", "Thickness (mm)", "Length (mm)", "Width (mm)", "Weight (kg)"].map((h) => (
                    <th key={h} className="border p-2 text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.itemId} className={r.disabled ? "opacity-50" : ""}>
                    <td className="border p-2 text-center">
                      <input type="checkbox" checked={r.checked} disabled={r.disabled}
                        onChange={(e) => toggle(r.itemId, e.target.checked)} />
                    </td>
                    {[r.itemCode, r.itemName, r.qty, r.thickness, r.length, r.width, r.weight.toFixed(3)].map((v, i) => (
                      <td key={i} className="border p-2">{v}</td>
                    ))}
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={8} className="p-4 text-center text-gray-500">No set items found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t p-4 dark:border-gray-700">
          <Button variant="outlined" onClick={onClose}>Cancel</Button>
          <Button color="primary" disabled={selected.length === 0}
            onClick={() => { onSave(selected); onClose(); }}>
            Save
          </Button>
        </div>
      </div>
    </>
  );
}