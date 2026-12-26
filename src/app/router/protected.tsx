import { Navigate, RouteObject } from "react-router";

import AuthGuard from "@/middleware/AuthGuard";
import { DynamicLayout } from "../layouts/DynamicLayout";
// import { AppLayout } from "../layouts/AppLayout";

/**
 * Protected routes configuration
 * These routes require authentication to access
 * Uses AuthGuard middleware to verify user authentication
 */
const protectedRoutes: RouteObject = {
  id: "protected",
  Component: AuthGuard,
  children: [
    // The dynamic layout supports both the main layout and the sideblock.
    {
      Component: DynamicLayout,
      children: [
        {
          index: true,
          element: <Navigate to="/dashboards/home" />,
        },
        {
          path: "dashboards",
          children: [
            {
              index: true,
              element: <Navigate to="/dashboards/home" />,
            },
            {
              path: "home",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/dashboards/home/crm-analytics")
                ).default,
              }),
            },
          ],
        },

        {
          path: "master",
          children: [
            {
              index: true,
              element: <Navigate to="/master/category" replace />,
            },
            {
              path: "category",
              lazy: async () => ({
                Component: (await import("@/app/pages/master/category"))
                  .default,
              }),
            },

            {
              path: "product-series",
              lazy: async () => ({
                Component: (await import("@/app/pages/master/product-series"))
                  .default,
              }),
            },
            {
              path: "model",
              lazy: async () => ({
                Component: (await import("@/app/pages/master/model")).default,
              }),
            },
            {
              path: "variant",
              lazy: async () => ({
                Component: (await import("@/app/pages/master/variant")).default,
              }),
            },
            {
              path: "variant-structure",
              children: [
                {
                  index: true,
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/master/variant-structure")
                    ).default,
                  }),
                },
                {
                  path: "create",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/master/variant-structure/form")
                    ).default,
                  }),
                },
                {
                  path: "edit/:id",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/master/variant-structure/form")
                    ).default,
                  }),
                },
              ],
            },

            {
              path: "item-master",
              children: [
                {
                  index: true,
                  element: (
                    <Navigate to="/master/item-master/item-list" replace />
                  ),
                },
                {
                  path: "item-list",
                  lazy: async () => ({
                    Component: (await import("@/app/pages/master/item-master"))
                      .default,
                  }),
                },
                {
                  path: "create",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/master/item-master/form")
                    ).default,
                  }),
                },
                {
                  path: "edit/:id",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/master/item-master/form")
                    ).default,
                  }),
                },
                {
                  path: "view/:id",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/master/item-master/ItemMasterViewPage")
                    ).default,
                  }),
                },
                {
                  path: "barcode-manager",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/master/item-master/barcode-manager")
                    ).default,
                  }),
                },
                {
                  path: "item-category",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/master/item-master/iteam-category")
                    ).default,
                  }),
                },
                {
                  path: "unit-uom",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/master/item-master/unit-uom")
                    ).default,
                  }),
                },
                {
                  path: "item-group",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/master/item-master/iteam-group")
                    ).default,
                  }),
                },
                {
                  path: "sub-group",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/master/item-master/sub-group")
                    ).default,
                  }),
                },

                {
                  path: "item-location",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/master/item-master/location-master")
                    ).default,
                  }),
                },

                {
                  path: "bom",
                  children: [
                    {
                      index: true,
                      lazy: async () => ({
                        Component: (await import("@/app/pages/master/bom"))
                          .default,
                      }),
                    },
                    {
                      path: "create",
                      lazy: async () => ({
                        Component: (await import("@/app/pages/master/bom/form"))
                          .default,
                      }),
                    },
                    {
                      path: "edit/:id",
                      lazy: async () => ({
                        Component: (await import("@/app/pages/master/bom/form"))
                          .default,
                      }),
                    },
                    {
                      path: "view/:id",
                      lazy: async () => ({
                        Component: (
                          await import("@/app/pages/master/bom/BOMViewPage")
                        ).default,
                      }),
                    },
                  ],
                },
              ],
            },
          ],
        },

        {
          path: "master/brand",
          children: [
            {
              index: true,
              element: <Navigate to="/master/brand/body-type" replace />,
            },
            {
              path: "body-type",
              lazy: async () => ({
                Component: (await import("@/app/pages/master/brand/body-type"))
                  .default,
              }),
            },
            {
              path: "axle-brand",
              lazy: async () => ({
                Component: (await import("@/app/pages/master/brand/axle-brand"))
                  .default,
              }),
            },
            {
              path: "hydraulic-brand",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/master/brand/hydraulic-brand")
                ).default,
              }),
            },
            {
              path: "tyre-brand",
              lazy: async () => ({
                Component: (await import("@/app/pages/master/brand/tyre-brand"))
                  .default,
              }),
            },
          ],
        },

        {
          path: "master/quotation-master",
          children: [
            {
              index: true,
              element: (
                <Navigate to="/master/quotation-master/createmaster" replace />
              ),
            },
            {
              path: "createmaster",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/master/quotation-master/createmaster")
                ).default,
              }),
            },
            {
              path: "createpricing",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/master/quotation-master/createpricing")
                ).default,
              }),
            },
            {
              path: "modelprice",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/master/quotation-master/modelprice")
                ).default,
              }),
            },
          ],
        },

        {
          path: "enquiry-master",
          children: [
            {
              index: true,
              element: <Navigate to="/enquiry-master/enquiry-type" replace />,
            },

            {
              path: "enquiry-type",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/enquiry-master/enquiry-type/index")
                ).default,
              }),
            },

            {
              path: "enquiry-source",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/enquiry-master/enquiry-source")
                ).default,
              }),
            },

            {
              path: "profession",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/enquiry-master/profession")
                ).default,
              }),
            },

            {
              path: "enquiry-status",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/enquiry-master/enquiry-status")
                ).default,
              }),
            },

            {
              path: "banker",
              lazy: async () => ({
                Component: (await import("@/app/pages/enquiry-master/banker"))
                  .default,
              }),
            },

            {
              path: "finance",
              lazy: async () => ({
                Component: (await import("@/app/pages/enquiry-master/finance"))
                  .default,
              }),
            },
          ],
        },

        // {
        //   path: "item-master",
        //   children: [
        //     {
        //       index: true,
        //       lazy: async () => ({
        //         Component: (await import("@/app/pages/item-master")).default,
        //       }),
        //     },
        //     {
        //       path: "create",
        //       lazy: async () => ({
        //         Component: (await import("@/app/pages/item-master/form"))
        //           .default,
        //       }),
        //     },
        //     {
        //       path: "edit/:id",
        //       lazy: async () => ({
        //         Component: (await import("@/app/pages/item-master/form"))
        //           .default,
        //       }),
        //     },
        //   ],
        // },
        // {
        //   path: "item-master",
        //   children: [
        //     {
        //       index: true,
        //       element: <Navigate to="/item-master/item-list" replace />,
        //     },

        //     {
        //       path: "item-list",
        //       lazy: async () => ({
        //         Component: (await import("@/app/pages/item-master")).default,
        //       }),
        //     },

        //     {
        //       path: "create",
        //       lazy: async () => ({
        //         Component: (await import("@/app/pages/item-master/form"))
        //           .default,
        //       }),
        //     },

        //     {
        //       path: "edit/:id",
        //       lazy: async () => ({
        //         Component: (await import("@/app/pages/item-master/form"))
        //           .default,
        //       }),
        //     },

        //     {
        //       path: "barcode-manager",
        //       lazy: async () => ({
        //         Component: (
        //           await import("@/app/pages/item-master/barcode-manager")
        //         ).default,
        //       }),
        //     },

        //     {
        //       path: "item-category",
        //       lazy: async () => ({
        //         Component: (
        //           await import("@/app/pages/item-master/iteam-category")
        //         ).default,
        //       }),
        //     },

        //     {
        //       path: "item-group",
        //       lazy: async () => ({
        //         Component: (await import("@/app/pages/item-master/iteam-group"))
        //           .default,
        //       }),
        //     },
        //   ],
        // },
        {
          path: "accounting-master",
          children: [
            {
              index: true,
              element: <Navigate to="/accounting-master/debit-note" replace />,
            },

            {
              path: "debit-note",
              children: [
                {
                  index: true,
                  element: (
                    <Navigate
                      to="/accounting-master/debit-note/vendor-note"
                      replace
                    />
                  ),
                },

                {
                  path: "vendor-note",
                  children: [
                    {
                      index: true,
                      lazy: async () => ({
                        Component: (
                          await import("@/app/pages/accounting-master/debit-note/vendor-note")
                        ).default,
                      }),
                    },
                    {
                      path: ":vendorId/:type", // page 2 (type = grr | qc)
                      lazy: async () => ({
                        Component: (
                          await import("@/app/pages/accounting-master/debit-note/vendor-note/vendordocs")
                        ).default,
                      }),
                    },
                    {
                      path: "complete/:vendorId/:type", // complete list (type = grr | qc)
                      lazy: async () => ({
                        Component: (
                          await import("@/app/pages/accounting-master/debit-note/vendor-note/debitnotecomplete")
                        ).default,
                      }),
                    },
                    {
                      path: "create/:type/:id", // page 3
                      lazy: async () => ({
                        Component: (
                          await import("@/app/pages/accounting-master/debit-note/vendor-note/debitnoteform")
                        ).default,
                      }),
                    },
                  ],
                },
                {
                  path: "sales-purchase",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/accounting-master/debit-note/sales-purchase")
                    ).default,
                  }),
                },
                {
                  path: "debitnote-register",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/accounting-master/debit-note/debitnote-register")
                    ).default,
                  }),
                },
              ],
            },

            {
              path: "credit-note",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/accounting-master/credit-note")
                ).default,
              }),
            },

            {
              path: "cash-payment",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/accounting-master/cash-payment")
                ).default,
              }),
            },

            {
              path: "bank-payment",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/accounting-master/bank-payment")
                ).default,
              }),
            },

            {
              path: "cash-receipt",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/accounting-master/cash-receipt")
                ).default,
              }),
            },

            {
              path: "bank-receipt",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/accounting-master/bank-receipt")
                ).default,
              }),
            },

            {
              path: "contra",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/accounting-master/contra")
                ).default,
              }),
            },

            {
              path: "journal-entry",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/accounting-master/journal-entry")
                ).default,
              }),
            },
            {
              path: "cash-book",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/accounting-master/cash-book")
                ).default,
              }),
            },
            {
              path: "bank-book",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/accounting-master/bank-book")
                ).default,
              }),
            },
            {
              path: "ledger-report",
              children: [
                {
                  index: true,
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/accounting-master/ledger-report")
                    ).default,
                  }),
                },
                {
                  path: "details/:id",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/accounting-master/ledger-report/details")
                    ).default,
                  }),
                },
              ],
            },
          ],
        },
        {
          path: "purchase-master",
          children: [
            {
              index: true,
              element: (
                <Navigate to="/purchase-master/purchase-register" replace />
              ),
            },

            {
              path: "purchase-register",
              children: [
                {
                  index: true,
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/purchase-master/purchase-register")
                    ).default,
                  }),
                },
                {
                  path: "create",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/purchase-master/purchase-register/form")
                    ).default,
                  }),
                },
                {
                  path: "edit/:id",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/purchase-master/purchase-register/form")
                    ).default,
                  }),
                },
              ],
            },
            {
              path: "purchase-order",
              children: [
                {
                  index: true,
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/purchase-master/purchase-order")
                    ).default,
                  }),
                },
                {
                  path: "create",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/purchase-master/purchase-order")
                    ).default,
                  }),
                },
                {
                  path: "summary",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/purchase-master/purchase-order/PurchaseOrderSummaryPage")
                    ).default,
                  }),
                },
              ],
            },

            {
              path: "purchase-grr",
              children: [
                {
                  index: true,
                  // LIST
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/purchase-master/purchase-grr/index")
                    ).default,
                  }),
                },
                {
                  path: "create",
                  // CREATE form (GrrPage lives in grrindex.tsx)
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/purchase-master/purchase-grr/grrindex")
                    ).default,
                  }),
                },
                {
                  path: "view/:id",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/purchase-master/purchase-grr/grrindex")
                    ).default,
                  }),
                },
              ],
            },
            {
              path: "purchase-qc",
              children: [
                {
                  index: true,
                  // LIST
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/purchase-master/purchase-qc/index")
                    ).default,
                  }),
                },
                {
                  path: "create",
                  // CREATE form (GrrPage lives in grrindex.tsx)
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/purchase-master/purchase-qc/qcindex")
                    ).default,
                  }),
                },
                {
                  path: "view/:id",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/purchase-master/purchase-qc/qcindex")
                    ).default,
                  }),
                },
              ],
            },
            {
              path: "body-register",
              children: [
                {
                  index: true,
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/purchase-master/body-register")
                    ).default,
                  }),
                },
              ],
            },
            {
              path: "sales-register",
              children: [
                {
                  index: true,
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/purchase-master/sales-register")
                    ).default,
                  }),
                },
                {
                  path: "create",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/purchase-master/sales-register/form")
                    ).default,
                  }),
                },
                {
                  path: "edit/:id",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/purchase-master/sales-register/form")
                    ).default,
                  }),
                },
              ],
            },
          ],
        },
        {
          path: "RFQ",
          children: [
            {
              path: "request-for-quotation",
              children: [
                {
                  index: true,
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/RFQ/request-for-quotation")
                    ).default,
                  }),
                },
                {
                  path: "create",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/RFQ/request-for-quotation/form")
                    ).default,
                  }),
                },
                {
                  path: "edit/:id",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/RFQ/request-for-quotation/form")
                    ).default,
                  }),
                },
                 {
      path: "view/:id", // 👈 add
      lazy: async () => ({
        Component: (
          await import("@/app/pages/RFQ/request-for-quotation/RFQViewPage")
        ).default,
      }),
    },
              ],
            },
            {
              path: "received-quotation",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/RFQ/received-quotation/ReceivedQuotation")
                ).default,
              }),
            },
          ], // <-- YEH BRACKET MISSING THA
        }, // <-- YEH CURLY BRACE MISSING THA

        {
          path: "service-master",
          children: [
            // ---- Job Card ----
            {
              path: "job-card",
              children: [
                {
                  index: true,
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/service-master/job-card")
                    ).default,
                  }),
                },
                {
                  path: "create",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/service-master/job-card/JobCardForm")
                    ).JobCardForm,
                  }),
                },
                {
                  path: "edit/:id",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/service-master/job-card/JobCardForm")
                    ).JobCardForm,
                  }),
                },
                 {
      path: "view/:id", // 👈 add
      lazy: async () => ({
        Component: (
          await import("@/app/pages/service-master/job-card/JobCardViewPage")
        ).default,
      }),
    },
              ],
            },

            // ---- Inspection ----
            {
              path: "inspection-register",
              children: [
                {
                  index: true,
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/service-master/inspection-register")
                    ).default,
                  }),
                },
                {
                  path: "create",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/service-master/inspection-register/InspectionForm")
                    ).InspectionForm,
                  }),
                },
                {
                  path: "edit/:id",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/service-master/inspection-register/InspectionForm")
                    ).InspectionForm,
                  }),
                },
                  {
      path: "view/:id", // 👈 add
      lazy: async () => ({
        Component: (
          await import("@/app/pages/service-master/inspection-register/InspectionViewPage")
        ).default,
      }),
    },
              ],
            },
            {
              path: "parts-issue",
              children: [
                {
                  index: true,
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/service-master/parts-issue/index")
                    ).default,
                  }),
                },
                {
                  path: "create",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/service-master/parts-issue/partsissues")
                    ).PartsIssueForm,
                  }),
                },
                {
                  path: "edit/:id",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/service-master/parts-issue/partsissues")
                    ).PartsIssueForm,
                  }),
                },
              ],
            },
            {
              path: "jobcard-close",
              children: [
                {
                  index: true,
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/service-master/Jobcard-close/index")
                    ).default,
                  }),
                },
                {
                  path: "create",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/service-master/Jobcard-close/JobCardCloseForm")
                    ).JobCardCloseForm,
                  }),
                },
                {
                  path: "edit/:id",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/service-master/Jobcard-close/JobCardCloseForm")
                    ).JobCardCloseForm,
                  }),
                },
              ],
            },
            {
              path: "invoice",
              children: [
                {
                  index: true,
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/service-master/invoice/index")
                    ).default,
                  }),
                },
                {
                  path: "create",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/service-master/invoice/form/index")
                    ).default,
                  }),
                },
                {
                  path: "view/:id",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/service-master/invoice/view/index")
                    ).default,
                  }),
                },
              ],
            },
          ],
        },
        {
          path: "stock-report",
          children: [
            {
              index: true,
              element: <Navigate to="/stock-report/list" replace />, // ← redirect
            },
            {
              path: "list", // ← new path
              lazy: async () => ({
                Component: (await import("@/app/pages/stock-report")).default,
              }),
            },
            {
              path: "alert",
              lazy: async () => ({
                Component: (await import("@/app/pages/stock-alert")).default,
              }),
            },
            {
              path: ":itemId",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/stock-report/StockReportDetailPage")
                ).default,
              }),
            },
          ],
        },

        {
          path: "website",
          children: [
            {
              index: true,
              element: <Navigate to="/website/contact-enquiry" replace />,
            },
            {
              path: "contact-enquiry",
              lazy: async () => ({
                Component: (await import("@/app/pages/website/contact-enquiry"))
                  .default,
              }),
            },
            {
              path: "job-application",
              lazy: async () => ({
                Component: (await import("@/app/pages/website/job-application"))
                  .default,
              }),
            },
          ],
        },

        // In your route configuration file
        {
          path: "user-master",
          children: [
            {
              index: true,
              element: <Navigate to="/user-master/accounts" replace />,
            },
            {
              path: "accounts",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/user-master/create-account")
                ).default,
              }),
            },
            {
              path: "accounts/create",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/user-master/create-account/form")
                ).AccountForm,
              }),
            },
            {
              path: "accounts/edit/:id",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/user-master/create-account/form")
                ).AccountForm,
              }),
            },
            {
              path: "account-group",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/user-master/account-group")
                ).default,
              }),
            },
            {
              path: "create-employee",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/user-master/create-employee")
                ).default,
              }),
            },
            {
              path: "contractor-type",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/user-master/contractor-type")
                ).default,
              }),
            },
            {
              path: "contractor-employee",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/user-master/contractor-employee")
                ).default,
              }),
            },
          ],
        },
        {
          path: "lead-master",
          children: [
            {
              index: true,
              element: <Navigate to="/lead-master/enquiry" replace />,
            },

            {
              path: "enquiry",
              lazy: async () => ({
                Component: (await import("@/app/pages/lead-master/enquiry"))
                  .default,
              }),
            },

            {
              path: "quotation",
              lazy: async () => ({
                Component: (await import("@/app/pages/lead-master/quotation"))
                  .default,
              }),
            },

            {
              path: "sales-order",
              lazy: async () => ({
                Component: (await import("@/app/pages/lead-master/sales-order"))
                  .default,
              }),
            },

            // ✅ WORK ORDER
            {
              path: "work-order",
              children: [
                {
                  index: true,
                  element: (
                    <Navigate
                      to="/lead-master/work-order/create-order"
                      replace
                    />
                  ),
                },

                {
                  path: "create-order",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/lead-master/work-order/create-order")
                    ).default,
                  }),
                },

                {
                  path: "work-proccess",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/lead-master/work-order/work-proccess")
                    ).default,
                  }),
                },
                {
                  path: "material-availability",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/lead-master/work-order/material-availability")
                    ).default,
                  }),
                },
                {
                  path: "indent",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/lead-master/work-order/indent")
                    ).default,
                  }),
                },
              ],
            },
          ],
        },
        {
          path: "service-master",
          children: [
            // {
            //   index: true,
            //   lazy: async () => ({
            //     Component: (await import("@/app/pages/service-master/index"))
            //       .default,
            //   }),
            // },
            {
              path: "job-type",
              lazy: async () => ({
                Component: (await import("@/app/pages/service-master/job-type"))
                  .default,
              }),
            },
            {
              path: "service-type",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/service-master/service-type")
                ).default,
              }),
            },
            {
              path: "labour-code",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/service-master/labour-code")
                ).default,
              }),
            },
            {
              path: "complaint-master",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/service-master/complaint-master")
                ).default,
              }),
            },
          ],
        },
        // Followups
        {
          path: "followups",
          children: [
            {
              index: true,
              element: <Navigate to="todayfollowups" replace />,
            },

            {
              path: "todayfollowups",
              lazy: async () => ({
                Component: (await import("@/app/pages/followup/todayfolloups"))
                  .default,
              }),
            },

            {
              path: "follow-up/:id",
              lazy: async () => ({
                Component: (await import("@/app/pages/followup/followup"))
                  .default,
              }),
            },

            {
              path: "history/:id",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/followup/followuphistory")
                ).default,
              }),
            },
          ],
        },

        // ============================================================
        // SETTINGS
        // ============================================================
        {
          path: "settings",
          lazy: async () => ({
            Component: (await import("@/app/pages/settings/Layout")).default,
          }),
          children: [
            {
              index: true,
              element: <Navigate to="/settings/general" replace />,
            },

            {
              path: "general",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/settings/sections/General")
                ).default,
              }),
            },

            {
              path: "appearance",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/settings/sections/Appearance")
                ).default,
              }),
            },

            {
              path: "prefix",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/settings/sections/Prefix")
                ).default,
              }),
            },
            {
              path: "location",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/settings/sections/location")
                ).default,
              }),
            },
            {
              path: "itemcategory",
              lazy: async () => ({
                Component: (
                  await import("@/app/pages/settings/sections/itemcategory")
                ).default,
              }),
            },
            {
              path: "production",
              children: [
                {
                  index: true,
                  element: (
                    <Navigate to="/settings/production/main-process" replace />
                  ),
                },
                {
                  path: "main-process",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/settings/sections/prodcutionsettings")
                    ).default,
                  }),
                },
                {
                  path: "sub-process",
                  lazy: async () => ({
                    Component: (
                      await import("@/app/pages/settings/sections/prodcutionsettings/sub-process")
                    ).default,
                  }),
                },
              ],
            },
          ],
        },
      ],
    },

    // ============================================================
    // APP LAYOUT SETTINGS ROUTE REMOVED
    // ============================================================
    // {
    //   Component: AppLayout,
    //   children: [
    //     ...
    //   ],
    // },
  ],
};

export { protectedRoutes };
