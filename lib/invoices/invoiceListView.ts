import type { Bidder, Invoice } from "@/lib/db";

/** An invoice row as the Invoices page lists it, with its bidder joined in. */
export type InvoiceListRow = Invoice & { bidder?: Bidder };

export type InvoiceStatusFilter = "all" | "unpaid" | "paid";

export type InvoiceSortKey =
  | "invoiceNumber"
  | "paddle"
  | "bidder"
  | "subtotal"
  | "buyersPremium"
  | "tax"
  | "total"
  | "status";

export type SortDir = "asc" | "desc";

function bidderSortName(b: Bidder | undefined): string {
  if (!b) return "";
  return `${b.lastName ?? ""} ${b.firstName ?? ""}`.trim().toLowerCase();
}

/**
 * True when the row matches what the cashier typed: a paddle number, part of
 * the bidder's name (either order), or the invoice number. Empty matches all.
 */
export function invoiceMatchesQuery(row: InvoiceListRow, query: string): boolean {
  const q = query.trim().toLowerCase().replace(/^#/, "");
  if (!q) return true;
  if (row.invoiceNumber.toLowerCase().includes(q)) return true;
  const b = row.bidder;
  if (!b) return false;
  if (String(b.paddleNumber).includes(q)) return true;
  const first = (b.firstName ?? "").toLowerCase();
  const last = (b.lastName ?? "").toLowerCase();
  return (
    `${first} ${last}`.includes(q) ||
    `${last} ${first}`.includes(q) ||
    `${last}, ${first}`.includes(q)
  );
}

/** Rows whose paddle or invoice number is exactly what was typed. */
export function exactInvoiceMatches(
  rows: InvoiceListRow[],
  query: string
): InvoiceListRow[] {
  const q = query.trim().toLowerCase().replace(/^#/, "");
  if (!q) return [];
  return rows.filter(
    (r) =>
      r.invoiceNumber.toLowerCase() === q ||
      (r.bidder != null && String(r.bidder.paddleNumber) === q)
  );
}

export function filterInvoices(
  rows: InvoiceListRow[],
  status: InvoiceStatusFilter,
  query: string
): InvoiceListRow[] {
  return rows.filter(
    (r) => (status === "all" || r.status === status) && invoiceMatchesQuery(r, query)
  );
}

function compareInvoiceNumbers(a: InvoiceListRow, b: InvoiceListRow): number {
  return a.invoiceNumber.localeCompare(b.invoiceNumber, undefined, {
    numeric: true,
  });
}

export function sortInvoices(
  rows: InvoiceListRow[],
  key: InvoiceSortKey,
  dir: SortDir
): InvoiceListRow[] {
  const sign = dir === "asc" ? 1 : -1;
  const copy = [...rows];
  copy.sort((a, b) => {
    let cmp = 0;
    switch (key) {
      case "invoiceNumber":
        cmp = compareInvoiceNumbers(a, b);
        break;
      case "paddle": {
        // Rows without a bidder sort last whichever way the column is sorted.
        const pa = a.bidder?.paddleNumber;
        const pb = b.bidder?.paddleNumber;
        if (pa == null && pb == null) cmp = 0;
        else if (pa == null) return 1;
        else if (pb == null) return -1;
        else cmp = pa - pb;
        break;
      }
      case "bidder":
        cmp = bidderSortName(a.bidder).localeCompare(bidderSortName(b.bidder));
        break;
      case "subtotal":
        cmp = a.subtotal - b.subtotal;
        break;
      case "buyersPremium":
        cmp = a.buyersPremiumAmount - b.buyersPremiumAmount;
        break;
      case "tax":
        cmp = a.taxAmount - b.taxAmount;
        break;
      case "total":
        cmp = a.total - b.total;
        break;
      case "status":
        cmp = a.status.localeCompare(b.status);
        break;
      default:
        break;
    }
    // Ties keep invoice-number order so the list never jumps around.
    return cmp !== 0 ? cmp * sign : compareInvoiceNumbers(a, b);
  });
  return copy;
}

export type InvoiceSummary = {
  count: number;
  unpaidCount: number;
  paidCount: number;
  /** Sum of unpaid invoice totals. */
  outstanding: number;
  /** Sum of paid invoice totals. */
  collected: number;
};

function cents(n: number): number {
  return Math.round(n * 100) / 100;
}

export function summarizeInvoices(rows: InvoiceListRow[]): InvoiceSummary {
  let outstanding = 0;
  let collected = 0;
  let unpaidCount = 0;
  let paidCount = 0;
  for (const r of rows) {
    const total = Number.isFinite(r.total) ? r.total : 0;
    if (r.status === "paid") {
      paidCount += 1;
      collected += total;
    } else {
      unpaidCount += 1;
      outstanding += total;
    }
  }
  return {
    count: rows.length,
    unpaidCount,
    paidCount,
    outstanding: cents(outstanding),
    collected: cents(collected),
  };
}
