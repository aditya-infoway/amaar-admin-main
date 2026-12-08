import { RouteObject } from "react-router";

/**
 * Public routes configuration
 * These routes are accessible without authentication
 * Includes error pages, authentication pages, and other public content
 */
const publicRoutes: RouteObject = {
  id: "public",
  children: [
    {
      path: "rfq-quote/:token",
      lazy: async () => ({
        Component: (await import("@/app/pages/RFQ/RfqQuotePortal")).default,
      }),
    },
  ],
};

export { publicRoutes };
