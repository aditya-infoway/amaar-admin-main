import { ChevronLeftIcon } from "@heroicons/react/20/solid";
import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";

import { Page } from "@/components/shared/Page";
import { Button, Card } from "@/components/ui";
import { Get, toasterrormsg } from "@/ApiHelper";

interface ReadOnlyFieldProps {
  label: string;
  value?: string | number | null;
}

function ReadOnlyField({ label, value }: ReadOnlyFieldProps) {
  return (
    <div>
      <p className="dark:text-dark-300 mb-1 text-xs font-medium text-gray-500 uppercase">
        {label}
      </p>
      <p className="dark:text-dark-50 text-sm font-medium text-gray-800">
        {value !== undefined && value !== null && value !== "" ? value : "—"}
      </p>
    </div>
  );
}

export default function ItemMasterViewPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const mode = searchParams.get("mode"); // "set" | "normal"
  const isSetMode = mode === "set";

  const [item, setItem] = useState<any>(null);
  const [loading, setLoading] = useState(true);

 useEffect(() => {
  if (!id) return;
  (async () => {
    setLoading(true);
    try {
      const [res, listRes] = await Promise.all([
        Get(`master/itemmaster/${id}`, {}, false),
        Get("master/itemmaster/list", {}, false),
      ]);

      const data = res?.data?.data || res?.data;
      if (!data) {
        toasterrormsg("Item not found");
        return;
      }

      const list: any[] = listRes?.data?.data || [];
      const byId = (itemId: any) =>
        list.find((x) => String(x.itemId ?? x.id) === String(itemId));

      const row = byId(id) || {};

      setItem({
        ...data,
        categoryName: data.categoryName || row.categoryName,
        groupName: data.groupName || row.groupName,
        locationName: data.locationName || row.locationName,
        uomName: data.uomName || row.uomName,
        setChildItems: (data.setChildItems || []).map((c: any) => {
          const child = byId(c.itemId);
          return {
            ...c,
            itemName: c.itemName || child?.itemName,
            itemCode: c.itemCode || child?.itemCode,
          };
        }),
      });
    } catch (err) {
      toasterrormsg("Failed to load item details");
    } finally {
      setLoading(false);
    }
  })();
}, [id]);

  if (loading) {
    return (
      <Page title="View Item">
        <div className="px-(--margin-x) py-10 text-center text-sm text-gray-500">
          Loading...
        </div>
      </Page>
    );
  }

  if (!item) {
    return (
      <Page title="View Item">
        <div className="px-(--margin-x) py-10 text-center text-sm text-gray-500">
          Item not found.
        </div>
      </Page>
    );
  }

  return (
    <Page title={isSetMode ? "View Set Item" : "View Item"}>
      <div className="transition-content w-full px-(--margin-x) pb-8">
        <div className="flex items-center justify-between py-5 lg:py-6">
          <h2 className="dark:text-dark-50 text-primary border-primary border-b-4 text-xl font-bold tracking-wide lg:text-2xl">
            {isSetMode ? "View Set Item" : "View Item Master"}
          </h2>
          <Button
            type="button"
            color="primary"
            variant="outlined"
            onClick={() => navigate("/master/item-master")}
            title="Back"
            className="flex h-10 w-10 items-center justify-center p-0"
          >
            <ChevronLeftIcon className="size-5" />
          </Button>
        </div>

        <Card className="space-y-6 p-4 sm:p-6">
          <section>
            <h3 className="dark:text-dark-100 mb-4 text-lg font-medium text-gray-800">
              Basic Information
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <ReadOnlyField label="Item Category" value={item.categoryName} />
              <ReadOnlyField label="Group" value={item.groupName} />
              <ReadOnlyField label="Item Code" value={item.itemCode} />
              <ReadOnlyField label="Item Name" value={item.itemName} />
              <ReadOnlyField label="Short Name" value={item.shortName} />
              <ReadOnlyField label="HSN Code" value={item.hsnCode} />
              <ReadOnlyField label="Item Location" value={item.locationName || item.itemLocation} />
              <ReadOnlyField label="Unit / UOM" value={item.unit || item.uomName} />

              {!isSetMode && (
                <>
                  <ReadOnlyField label="Thickness (mm)" value={item.thickness} />
                  <ReadOnlyField label="Length (mm)" value={item.length} />
                  <ReadOnlyField label="Width (mm)" value={item.width} />
                  <ReadOnlyField label="Weight (kg)" value={item.weight} />
                </>
              )}
            </div>
          </section>

          {/* Set Items section only for Set mode */}
          {isSetMode && (
            <section>
              <h3 className="dark:text-dark-100 mb-4 text-lg font-medium text-gray-800">
                Set Items
              </h3>
              {Array.isArray(item.setChildItems) && item.setChildItems.length > 0 ? (
                <div className="dark:border-dark-500 overflow-x-auto rounded-md border border-gray-200">
                  <table className="w-full border-collapse text-sm [&_td]:border [&_td]:border-gray-200 [&_td]:px-3 [&_td]:py-2 [&_th]:border [&_th]:border-gray-200 [&_th]:px-3 [&_th]:py-2">
                    <thead>
                      <tr className="bg-gray-100 text-left dark:bg-gray-700">
                        <th>#</th>
                        <th>Item</th>
                        <th className="text-right">Qty</th>
                      </tr>
                    </thead>
                    <tbody>
                      {item.setChildItems.map((c: any, i: number) => (
                        <tr key={`${c.itemId}-${i}`}>
                          <td>{i + 1}</td>
                          <td>
                            {c.itemName
                              ? `${c.itemCode ? c.itemCode + " - " : ""}${c.itemName}`
                              : c.itemId}
                          </td>
                          <td className="text-right">{c.qty}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-gray-500">No set items added.</p>
              )}
            </section>
          )}

          {/* Tax & Stock only for Normal mode */}
          {!isSetMode && (
            <>
              <section>
                <h3 className="dark:text-dark-100 mb-4 text-lg font-medium text-gray-800">
                  Tax &amp; Stock
                </h3>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <ReadOnlyField label="Tax Slab" value={item.taxSlab} />
                  <ReadOnlyField
                    label="Stock Mapping"
                    value={item.stockMapping ? "Yes" : "No"}
                  />
                  {item.stockMapping && (
                    <>
                      <ReadOnlyField label="Min Qty" value={item.minQty} />
                      <ReadOnlyField label="Max Qty" value={item.maxQty} />
                    </>
                  )}
                </div>
              </section>

              <div className="grid gap-4 sm:grid-cols-3">
                <ReadOnlyField label="Opening Stock" value={item.openingStock} />
                <ReadOnlyField label="Stock Value" value={item.stockValue} />
              </div>
            </>
          )}

          <div className="dark:border-dark-500 flex justify-end gap-3 border-t border-gray-200 pt-4">
            <Button
              type="button"
              color="primary"
              onClick={() =>
                navigate(`/master/item-master/edit/${id}${isSetMode ? "?mode=set" : ""}`)
              }
            >
              Edit
            </Button>
            <Button
              type="button"
              variant="outlined"
              onClick={() => navigate("/master/item-master")}
            >
              Back
            </Button>
          </div>
        </Card>
      </div>
    </Page>
  );
}