import { useEffect, useMemo, useState, Fragment } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  ChevronLeftIcon,
  EyeIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import {
  Dialog,
  DialogPanel,
  Transition,
  TransitionChild,
} from "@headlessui/react";

import { Page } from "@/components/shared/Page";
import {
  Button,
  Card,
  Table,
  TBody,
  Td,
  Th,
  THead,
  Tr,
} from "@/components/ui";
import { Get, toasterrormsg } from "@/ApiHelper";

export default function RFQViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [rfq, setRfq] = useState<any>(null);
  const [vendorDrawerItem, setVendorDrawerItem] = useState<any | null>(null);
  const [vendorDrawerOpen, setVendorDrawerOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        setLoading(true);
        const res = await Get(`rfq/${id}`, {}, false);
        const data = res?.data?.data || res?.data;
        if (data) setRfq(data);
        else toasterrormsg("RFQ not found");
      } catch (err: any) {
        toasterrormsg(
          err?.response?.data?.message || "Failed to load RFQ details",
        );
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  // 👇 suppliers ke items ko flatten karke ek list banayein
  const items = useMemo(() => {
    if (!rfq?.suppliers) return [];
    const flat: any[] = [];
    rfq.suppliers.forEach((s: any) => {
      (s.items || []).forEach((it: any) => {
        flat.push({
          ...it,
          supplierName: s.supplierName,
          mobileNo: s.mobileNo,
          quoteStatus: s.quoteStatus,
        });
      });
    });
    return flat;
  }, [rfq]);

  // 👇 unique items (same item multiple suppliers ke saath ho to ek row me dikhaye)
  const groupedItems = useMemo(() => {
    const map = new Map<number, any>();
    items.forEach((it) => {
      if (!map.has(it.itemId)) {
        map.set(it.itemId, {
          ...it,
          suppliers: [],
        });
      }
      map.get(it.itemId).suppliers.push({
        supplierId: it.supplierId,
        supplierName: it.supplierName,
        mobileNo: it.mobileNo,
        rate: it.rate,
        quoteStatus: it.quoteStatus,
      });
    });
    return Array.from(map.values());
  }, [items]);

  const info = rfq
    ? [
        ["RFQ Number", rfq.rfqNo],
        [
          "RFQ Date",
          rfq.rfqDate
            ? new Date(rfq.rfqDate).toLocaleDateString("en-GB")
            : "—",
        ],
        ["Indent No.", rfq.indentNo || "—"],
        ["Model Name", rfq.modelName || "—"],
        ["Created By", rfq.createdBy || "—"],
        ["Created Type", rfq.createdType || "—"],
      ]
    : [];

  return (
    <Page title="RFQ Details">
      <div className="transition-content w-full px-(--margin-x) pb-8">
        <div className="flex items-center justify-between py-5 lg:py-6">
          <h2 className="dark:text-dark-50 text-primary border-primary border-b-4 text-xl font-bold tracking-wide lg:text-2xl">
            Request For Quotation Details
          </h2>
          <Link to="/RFQ/request-for-quotation">
            <Button
              type="button"
              color="primary"
              variant="outlined"
              className="flex h-10 w-10 items-center justify-center p-0"
              title="Back"
            >
              <ChevronLeftIcon className="size-5" />
            </Button>
          </Link>
        </div>

        <Card className="space-y-6 p-4 sm:p-6">
          {loading ? (
            <div className="py-10 text-center text-sm text-gray-500">
              Loading RFQ details...
            </div>
          ) : !rfq ? (
            <div className="py-10 text-center text-sm text-gray-500">
              RFQ not found.
            </div>
          ) : (
            <>
              {/* Basic Info */}
              <section>
                <h3 className="dark:text-dark-100 mb-4 text-lg font-medium text-gray-800">
                  Basic Information
                </h3>
                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {info.map(([label, value]) => (
                    <div key={label as string}>
                      <dt className="text-xs text-gray-400">{label}</dt>
                      <dd className="dark:text-dark-50 text-sm font-semibold text-gray-800">
                        {value || "—"}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

              {/* Items Table */}
              <section>
                <h3 className="dark:text-dark-100 mb-4 text-lg font-medium text-gray-800">
                  Items ({groupedItems.length})
                </h3>
                <div className="table-wrapper dark:border-dark-500 max-h-96 overflow-auto rounded-lg border border-gray-200">
                  <Table hoverable className="w-full min-w-225 text-left">
                    <THead>
                      <Tr>
                        <Th className="sticky top-0 z-10 w-14 text-center">SR No</Th>
                        <Th className="sticky top-0 z-10">Item Code</Th>
                        <Th className="sticky top-0 z-10">Item Name</Th>
                        <Th className="sticky top-0 z-10">HSN</Th>
                        <Th className="sticky top-0 z-10">Unit</Th>
                        <Th className="sticky top-0 z-10 text-right">Qty</Th>
                        <Th className="sticky top-0 z-10 text-center">Tax %</Th>
                        <Th className="sticky top-0 z-10">Vendors</Th>
                      </Tr>
                    </THead>
                    <TBody>
                      {groupedItems.length === 0 ? (
                        <Tr>
                          <Td colSpan={8} className="py-8 text-center text-sm text-gray-400">
                            No items found.
                          </Td>
                        </Tr>
                      ) : (
                        groupedItems.map((item, index) => (
                          <Tr key={item.itemId ?? index}>
                            <Td className="text-center text-gray-400">{index + 1}</Td>
                            <Td>{item.itemCode || "—"}</Td>
                            <Td>{item.itemName}</Td>
                            <Td>{item.hsnCode || "—"}</Td>
                            <Td>{item.unit || "—"}</Td>
                            <Td className="text-right">{item.qty}</Td>
                            <Td className="text-center">
                              <span className="bg-primary/10 text-primary rounded-full px-2 py-0.5 text-xs font-bold">
                                {item.gstPct}%
                              </span>
                            </Td>
                            <Td className="text-center">
                              <Button
                                variant="flat"
                                color="info"
                                className="h-8 gap-1.5 px-2"
                                onClick={() => {
                                  setVendorDrawerItem(item);
                                  setVendorDrawerOpen(true);
                                }}
                              >
                                <EyeIcon className="size-4.5" />
                                <span className="text-xs font-semibold">
                                  {(item.suppliers || []).length}
                                </span>
                              </Button>
                            </Td>
                          </Tr>
                        ))
                      )}
                    </TBody>
                  </Table>
                </div>
              </section>
            </>
          )}
        </Card>

        {/* Vendor Drawer */}
        <Transition appear show={vendorDrawerOpen} as={Fragment}>
          <Dialog
            as="div"
            className="relative z-100"
            onClose={() => setVendorDrawerOpen(false)}
          >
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
              <div className="dark:border-dark-500 bg-primary-600 flex items-center justify-between border-b border-gray-200 px-4 py-4 sm:px-5">
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold text-white">Vendors</h3>
                  <p className="truncate text-xs text-white/80">
                    {vendorDrawerItem?.itemName} (
                    {vendorDrawerItem?.itemCode || "—"})
                  </p>
                </div>
                <Button
                  onClick={() => setVendorDrawerOpen(false)}
                  variant="flat"
                  isIcon
                  className="size-6 rounded-full text-white"
                >
                  <XMarkIcon className="size-4.5" />
                </Button>
              </div>
              <div className="hide-scrollbar grow space-y-2 overflow-y-auto px-4 py-4 sm:px-5">
                {(vendorDrawerItem?.suppliers || []).map(
                  (s: any, idx: number) => (
                    <div
                      key={s.supplierId ?? idx}
                      className="dark:border-dark-500 flex items-start gap-3 rounded-xl border border-gray-200 p-3"
                    >
                      <span className="bg-primary/10 text-primary flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="dark:text-dark-50 block truncate text-sm font-semibold text-gray-800">
                          {s.supplierName || "Unknown"}
                        </span>
                        <span className="mt-0.5 block text-xs text-gray-500">
                          Mobile: {s.mobileNo || "—"}
                        </span>
                        <span className="mt-0.5 block text-xs text-gray-500">
                          Status: {s.quoteStatus || "—"}
                        </span>
                      </div>
                    </div>
                  ),
                )}
              </div>
              <div className="dark:border-dark-500 flex justify-end gap-3 border-t border-gray-200 px-4 py-4 sm:px-5">
                <Button type="button" onClick={() => setVendorDrawerOpen(false)}>
                  Close
                </Button>
              </div>
            </TransitionChild>
          </Dialog>
        </Transition>
      </div>
    </Page>
  );
}