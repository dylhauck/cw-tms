export const accountingGroups = [
  {
    heading: "Accounts Receivable",
    links: [
      { slug: "collections-summary", name: "Collections Summary" },
      { slug: "invoice-search", name: "Invoice Search" },
      { slug: "payment-history", name: "Payment History" },
      { slug: "credit-hold", name: "Credit Hold" },
    ],
  },
  {
    heading: "Accounts Payable",
    links: [
      { slug: "approve-bills", name: "Approve Bills" },
      { slug: "unapproved-bills-summary", name: "Unapproved Bills Summary" },
      { slug: "billing-variance-report", name: "Billing Variance Report" },
      { slug: "dispute-log", name: "Dispute Log" },
      { slug: "approved-bills-summary", name: "Approved Bills Summary" },
      { slug: "bills-search", name: "Bills Search" },
    ],
  },
  {
    heading: "Accounting Management",
    links: [
      { slug: "gl-report", name: "GL Report" },
      { slug: "shipment-search", name: "Shipment Search" },
      { slug: "unmatched-shipment-list", name: "Unmatched Shipment List" },
    ],
  },
] as const;
