import { describe, expect, it } from "vitest";
import type { Bidder } from "@/lib/db";
import {
  exactInvoiceMatches,
  filterInvoices,
  invoiceMatchesQuery,
  sortInvoices,
  summarizeInvoices,
  type InvoiceListRow,
} from "@/lib/invoices/invoiceListView";

const when = new Date("2026-11-01T00:00:00Z");

function bidder(id: number, paddle: number, first: string, last: string): Bidder {
  return {
    id,
    eventId: 1,
    paddleNumber: paddle,
    firstName: first,
    lastName: last,
    createdAt: when,
    updatedAt: when,
  };
}

function inv(
  invoiceNumber: string,
  b: Bidder | undefined,
  total: number,
  status: "paid" | "unpaid" = "unpaid"
): InvoiceListRow {
  return {
    id: Number(invoiceNumber.replace(/\D/g, "")) || 0,
    eventId: 1,
    bidderId: b?.id ?? 0,
    invoiceNumber,
    subtotal: total,
    buyersPremiumAmount: 0,
    taxAmount: 0,
    total,
    status,
    generatedAt: when,
    bidder: b,
  };
}

const jenny = bidder(1, 12, "Jenny", "LaForest");
const sam = bidder(2, 7, "Sam", "Abbott");
const shane = bidder(3, 120, "Shane", "Delarm");

const rows: InvoiceListRow[] = [
  inv("INV-10", jenny, 150.1, "unpaid"),
  inv("INV-2", sam, 40.2, "paid"),
  inv("INV-3", shane, 99.9, "unpaid"),
  inv("INV-4", undefined, 5, "unpaid"),
];

describe("invoiceMatchesQuery", () => {
  it("matches everything for an empty query", () => {
    expect(rows.every((r) => invoiceMatchesQuery(r, "  "))).toBe(true);
  });

  it("matches a paddle number, with or without #", () => {
    expect(invoiceMatchesQuery(rows[0]!, "12")).toBe(true);
    expect(invoiceMatchesQuery(rows[0]!, "#12")).toBe(true);
    expect(invoiceMatchesQuery(rows[1]!, "12")).toBe(false);
  });

  it("matches names in either order, case-insensitively", () => {
    expect(invoiceMatchesQuery(rows[0]!, "jenny la")).toBe(true);
    expect(invoiceMatchesQuery(rows[0]!, "laforest jen")).toBe(true);
    expect(invoiceMatchesQuery(rows[0]!, "LaForest, Jenny")).toBe(true);
    expect(invoiceMatchesQuery(rows[1]!, "jenny")).toBe(false);
  });

  it("matches the invoice number", () => {
    expect(invoiceMatchesQuery(rows[3]!, "inv-4")).toBe(true);
  });
});

describe("exactInvoiceMatches", () => {
  it("finds the one bidder whose paddle is exactly the query", () => {
    // "12" is also part of paddle 120, but only paddle 12 is exact.
    expect(exactInvoiceMatches(rows, "12").map((r) => r.invoiceNumber)).toEqual([
      "INV-10",
    ]);
  });

  it("finds an invoice number exactly", () => {
    expect(exactInvoiceMatches(rows, "inv-2").map((r) => r.invoiceNumber)).toEqual([
      "INV-2",
    ]);
  });

  it("returns nothing for an empty query", () => {
    expect(exactInvoiceMatches(rows, "")).toEqual([]);
  });
});

describe("filterInvoices", () => {
  it("combines the status filter with the search", () => {
    expect(filterInvoices(rows, "unpaid", "").map((r) => r.invoiceNumber)).toEqual([
      "INV-10",
      "INV-3",
      "INV-4",
    ]);
    expect(filterInvoices(rows, "paid", "jenny")).toEqual([]);
    expect(filterInvoices(rows, "all", "sam").map((r) => r.invoiceNumber)).toEqual([
      "INV-2",
    ]);
  });
});

describe("sortInvoices", () => {
  const ids = (list: InvoiceListRow[]) => list.map((r) => r.invoiceNumber);

  it("sorts invoice numbers numerically", () => {
    expect(ids(sortInvoices(rows, "invoiceNumber", "asc"))).toEqual([
      "INV-2",
      "INV-3",
      "INV-4",
      "INV-10",
    ]);
    expect(ids(sortInvoices(rows, "invoiceNumber", "desc"))).toEqual([
      "INV-10",
      "INV-4",
      "INV-3",
      "INV-2",
    ]);
  });

  it("sorts by paddle, keeping rows without a bidder last both ways", () => {
    expect(ids(sortInvoices(rows, "paddle", "asc"))).toEqual([
      "INV-2",
      "INV-10",
      "INV-3",
      "INV-4",
    ]);
    expect(ids(sortInvoices(rows, "paddle", "desc"))).toEqual([
      "INV-3",
      "INV-10",
      "INV-2",
      "INV-4",
    ]);
  });

  it("sorts by bidder last name", () => {
    expect(ids(sortInvoices(rows, "bidder", "asc"))).toEqual([
      "INV-4",
      "INV-2",
      "INV-3",
      "INV-10",
    ]);
  });

  it("sorts by total, largest first when descending", () => {
    expect(ids(sortInvoices(rows, "total", "desc"))).toEqual([
      "INV-10",
      "INV-3",
      "INV-2",
      "INV-4",
    ]);
  });

  it("breaks ties by invoice number and does not change the input", () => {
    const before = ids(rows);
    expect(ids(sortInvoices(rows, "status", "asc"))).toEqual([
      "INV-2",
      "INV-3",
      "INV-4",
      "INV-10",
    ]);
    expect(ids(rows)).toEqual(before);
  });
});

describe("summarizeInvoices", () => {
  it("adds up outstanding and collected to the cent", () => {
    expect(summarizeInvoices(rows)).toEqual({
      count: 4,
      unpaidCount: 3,
      paidCount: 1,
      outstanding: 255,
      collected: 40.2,
    });
  });

  it("handles an empty list", () => {
    expect(summarizeInvoices([])).toEqual({
      count: 0,
      unpaidCount: 0,
      paidCount: 0,
      outstanding: 0,
      collected: 0,
    });
  });
});
