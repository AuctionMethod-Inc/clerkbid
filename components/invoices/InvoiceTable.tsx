"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, FileText, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { formatCurrency } from "@/lib/utils/formatCurrency";
import { formatDateOnly } from "@/lib/utils/formatDate";
import { PAYMENT_METHODS } from "@/lib/utils/constants";
import { invoiceRowKey, ResaleFlag } from "@/components/invoices/ResaleFlag";
import {
  sortInvoices,
  type InvoiceListRow,
  type InvoiceSortKey,
  type SortDir,
} from "@/lib/invoices/invoiceListView";

export type InvoiceWithBidder = InvoiceListRow;

/** Money and number columns start largest-first; text columns A to Z. */
const DESC_FIRST: ReadonlySet<InvoiceSortKey> = new Set<InvoiceSortKey>([
  "subtotal",
  "buyersPremium",
  "tax",
  "total",
]);

function paymentLabel(value: string | undefined): string {
  if (!value) return "—";
  return PAYMENT_METHODS.find((p) => p.value === value)?.label ?? value;
}

export function InvoiceTable({
  rows,
  currencySymbol,
  onRowClick,
  onPrint,
  onMarkPaid,
  emptyMessage = "No invoices match this filter.",
}: {
  rows: InvoiceWithBidder[];
  currencySymbol: string;
  onRowClick: (inv: InvoiceWithBidder) => void;
  onPrint: (inv: InvoiceWithBidder) => void;
  onMarkPaid: (inv: InvoiceWithBidder) => void;
  emptyMessage?: string;
}) {
  const sym = currencySymbol;
  const [sortKey, setSortKey] = useState<InvoiceSortKey>("invoiceNumber");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const sorted = useMemo(
    () => sortInvoices(rows, sortKey, sortDir),
    [rows, sortKey, sortDir]
  );

  function toggleSort(key: InvoiceSortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(DESC_FIRST.has(key) ? "desc" : "asc");
    }
  }

  const th = (
    key: InvoiceSortKey,
    label: string,
    align: "left" | "right" = "left"
  ) => {
    const active = sortKey === key;
    const Arrow = sortDir === "asc" ? ArrowUp : ArrowDown;
    return (
      <th
        scope="col"
        aria-sort={
          active ? (sortDir === "asc" ? "ascending" : "descending") : "none"
        }
        className={`px-3 py-2 ${align === "right" ? "text-right" : "text-left"}`}
      >
        <button
          type="button"
          onClick={() => toggleSort(key)}
          className={`inline-flex items-center gap-1 rounded font-semibold text-navy hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-navy dark:text-slate-200 ${
            align === "right" ? "flex-row-reverse" : ""
          }`}
        >
          {label}
          {active ? (
            <Arrow className="h-3.5 w-3.5" aria-hidden />
          ) : (
            <span className="inline-block h-3.5 w-3.5" aria-hidden />
          )}
        </button>
      </th>
    );
  };

  return (
    <div
      className="w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain rounded-xl border border-navy/10 bg-white [-webkit-overflow-scrolling:touch] dark:border-slate-700 dark:bg-slate-900 max-sm:-mx-4 max-sm:px-4 sm:mx-0 sm:px-0"
      role="region"
      aria-label="Invoice list"
    >
      <table className="w-full min-w-[720px] text-sm sm:min-w-[880px] md:min-w-[980px]">
        <thead className="border-b border-navy/10 bg-surface dark:border-slate-700 dark:bg-slate-800/80">
          <tr>
            {th("invoiceNumber", "Invoice #")}
            {th("paddle", "Paddle")}
            {th("bidder", "Bidder")}
            {th("subtotal", "Hammer", "right")}
            {th("buyersPremium", "Buyer prem.", "right")}
            {th("tax", "Tax", "right")}
            {th("total", "Total", "right")}
            {th("status", "Status")}
            <th
              scope="col"
              className="px-3 py-2 text-left font-semibold text-navy dark:text-slate-200"
            >
              Payment
            </th>
            <th
              scope="col"
              className="px-3 py-2 text-right font-semibold text-navy dark:text-slate-200"
            >
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-navy/10 dark:divide-slate-700">
          {sorted.length === 0 ? (
            <tr>
              <td colSpan={10} className="px-3 py-8 text-center text-muted">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            sorted.map((inv) => (
              <tr
                key={invoiceRowKey(inv)}
                className="cursor-pointer hover:bg-surface/60 dark:hover:bg-slate-800/60"
                onClick={() => onRowClick(inv)}
              >
                <td className="px-3 py-2 font-mono font-medium text-navy dark:text-slate-200">
                  {inv.invoiceNumber}
                </td>
                <td className="px-3 py-2 font-mono">
                  {inv.bidder ? (
                    `#${inv.bidder.paddleNumber}`
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
                <td className="px-3 py-2">
                  {inv.bidder ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="text-ink dark:text-slate-100">
                        {inv.bidder.firstName} {inv.bidder.lastName}
                      </span>
                      <ResaleFlag resaleNumber={inv.bidder.resaleNumber} />
                    </span>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
                <td className="px-3 py-2 text-right font-mono">
                  {formatCurrency(inv.subtotal, sym)}
                </td>
                <td className="px-3 py-2 text-right font-mono">
                  {formatCurrency(inv.buyersPremiumAmount, sym)}
                </td>
                <td className="px-3 py-2 text-right font-mono">
                  {formatCurrency(inv.taxAmount, sym)}
                </td>
                <td className="px-3 py-2 text-right font-mono font-semibold text-gold">
                  {formatCurrency(inv.total, sym)}
                </td>
                <td className="px-3 py-2">
                  <Badge tone={inv.status === "paid" ? "success" : "warning"}>
                    {inv.status}
                  </Badge>
                </td>
                <td className="px-3 py-2 text-muted">
                  {inv.status === "paid" ? (
                    <span className="text-xs">
                      {paymentLabel(inv.paymentMethod)}
                      {inv.paymentDate
                        ? ` · ${formatDateOnly(inv.paymentDate)}`
                        : ""}
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-3 py-2 text-right">
                  <Button
                    variant="ghost"
                    type="button"
                    className="!p-1.5"
                    aria-label="Print invoice"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPrint(inv);
                    }}
                  >
                    <FileText className="h-4 w-4" />
                  </Button>
                  {inv.status === "unpaid" ? (
                    <Button
                      variant="ghost"
                      type="button"
                      className="!p-1.5"
                      aria-label="Mark paid"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMarkPaid(inv);
                      }}
                    >
                      <CreditCard className="h-4 w-4" />
                    </Button>
                  ) : null}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
