import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { Get, toasterrormsg } from "@/ApiHelper";

export default function SetPurchaseDrawer({
  setItem,
  catalog,
  onClose,
  onSave,
}: any) {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!setItem) return;
    let cancelled = false;
    setRows([]);
    setLoading(true);

    (async () => {
      try {
        const res = await Get(`master/itemmaster/${setItem.itemId}`, {}, false);
        if (cancelled) return;

        const list = (res?.data?.data?.setChildItems || []).flatMap(
          (c: any) => {
            const m = catalog.find(
              (x: any) => String(x.itemId) === String(c.itemId),
            );
            if (!m) return [];
            return [
              {
                itemId: m.itemId,
                itemCode: m.itemCode,
                itemName: m.itemName,
                hsnCode: m.hsnCode,
                uom: m.unit,
                gstPct: parseFloat(m.taxSlab) || 0,
                qty: String(c.qty),
                rate: String(m.salesPrice || ""),
                discount: "0",
                checked: true,
              },
            ];
          },
        );
        setRows(list);
      } catch {
        if (!cancelled) toasterrormsg("Failed to load set items");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [setItem, catalog]);

  if (!setItem) return null;

  const update = (i: number, key: string, value: any) =>
    setRows((prev) =>
      prev.map((r, x) => (x === i ? { ...r, [key]: value } : r)),
    );

  const calc = (r: any) => {
    const gross = (Number(r.qty) || 0) * (Number(r.rate) || 0);
    const amount = gross * (1 - (Number(r.discount) || 0) / 100);
    const gst = (amount * r.gstPct) / 100;
    return { amount, gst, total: amount + gst };
  };

  const selected = rows.filter((r) => r.checked);
  const total = selected.reduce((s, r) => s + calc(r).total, 0);

  const handleSave = () => {
    if (selected.length === 0)
      return toasterrormsg("Please select at least one item");
    if (selected.some((r) => !(Number(r.qty) > 0)))
      return toasterrormsg("Qty must be greater than 0");
    if (
      selected.some((r) => Number(r.discount) < 0 || Number(r.discount) > 100)
    )
      return toasterrormsg("Discount must be between 0 and 100");
    onSave(selected);
    onClose();
  };

  const inputCls =
    "w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-right text-sm dark:border-gray-600 dark:bg-gray-800";
  const labelCls =
    "mb-1 text-xs font-semibold text-gray-500 dark:text-gray-400";
  const valueCls =
    "py-1.5 text-sm font-semibold text-gray-800 dark:text-gray-100";
  return (
    <>
      <div className="fixed inset-0 z-[99] bg-black/40" onClick={onClose} />
      <div className="fixed top-0 right-0 z-[100] flex h-full w-full flex-col bg-white shadow-2xl lg:w-[60%] dark:bg-gray-800">
        <div className="bg-primary-600 px-5 py-4 text-base font-bold text-white">
          Set Items: {setItem.itemName}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading && <p className="text-sm text-gray-500">Loading...</p>}
          {!loading && rows.length === 0 && (
            <p className="text-sm text-gray-500">No items found in this set.</p>
          )}

          <div className="overflow-x-auto">
            <div className="min-w-[1060px] space-y-3">
              {rows.map((r, i) => (
                <div
                  key={r.itemId}
                  className="flex items-stretch overflow-hidden rounded-lg border border-gray-200 dark:border-gray-600"
                >
                  {/* Checkbox */}
                  <div className="bg-primary-50/70 dark:bg-primary-900/10 flex items-center px-3">
                    <input
                      type="checkbox"
                      checked={r.checked}
                      onChange={(e) => update(i, "checked", e.target.checked)}
                    />
                  </div>

                  {/* Left: Item Name upar, Item Details niche — light primary bg */}
                  <div className="bg-primary-50/70 dark:bg-primary-900/10 min-w-0 flex-1 border-r-2 border-gray-300 py-3 pr-3 pl-3 dark:border-gray-500">
                    <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                      Item Name
                    </p>
                    <p className="mb-2 text-sm font-semibold break-words text-gray-800 dark:text-gray-100">
                      {r.itemName || "—"}
                    </p>

                    {/* Item Details — Item Name ke niche */}
                    <div className="bg-primary-50/70 dark:bg-primary-900/20 grid grid-cols-4 gap-3 rounded-md p-2">
                      {[
                        ["Item Code", r.itemCode],
                        ["HSN Code", r.hsnCode],
                        ["UOM", r.uom],
                        ["GST %", `${r.gstPct}%`],
                      ].map(([label, value]) => (
                        <div key={label} className="min-w-0">
                          <p className="text-[10px] font-semibold tracking-wide text-gray-400 uppercase dark:text-gray-500">
                            {label}
                          </p>
                          <p className="text-xs font-medium break-words text-gray-700 dark:text-gray-200">
                            {value || "—"}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right: Qty / Rate / Disc / Amount / GST / Total */}
                  <div className="flex divide-x divide-gray-200 dark:divide-gray-600">
                    {[
                      ["Qty", "qty", "w-24"],
                      ["Rate (per qty)", "rate", "w-32"],
                      ["Disc (%)", "discount", "w-24"],
                    ].map(([label, key, width]) => (
                      <div key={key} className={`${width} px-2 py-3`}>
                        <p className={labelCls}>{label}</p>
                        <input
                          type="number"
                          min={0}
                          className={inputCls}
                          value={r[key]}
                          onChange={(e) => update(i, key, e.target.value)}
                        />
                      </div>
                    ))}

                    {/* Disc ke baad dark border — Qty se pehle wale border jaisa */}
                    <div className="bg-primary-50/70 w-28 border-l-2 border-gray-300 px-2 py-3 text-right dark:border-gray-500 dark:bg-primary-900/10">
                      <p className={labelCls}>Amount</p>
                      <p className={valueCls}>
                        ₹ {Number(calc(r).amount).toFixed(2)}
                      </p>
                    </div>
                    <div className="bg-primary-50/70 w-28 px-2 py-3 text-right dark:bg-primary-900/10">
                      <p className={labelCls}>GST Amt</p>
                      <p className={valueCls}>
                        ₹ {Number(calc(r).gst).toFixed(2)}
                      </p>
                    </div>
                    <div className="bg-primary-50/70 w-28 px-2 py-3 text-right dark:bg-primary-900/10">
                      <p className={labelCls}>Total</p>
                      <p className={valueCls}>
                        ₹ {Number(calc(r).total).toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-gray-200 px-5 py-4 dark:border-gray-700">
          <span className="text-sm font-bold">Total: ₹ {total.toFixed(2)}</span>
          <div className="flex gap-3">
            <Button variant="outlined" onClick={onClose}>
              Cancel
            </Button>
            <Button color="primary" onClick={handleSave} disabled={loading}>
              Save Items
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
