import { describe, expect, it } from "vitest";
import {
  contentMaxWidthClass,
  isWideWorkspacePath,
} from "@/components/layout/contentWidth";

describe("isWideWorkspacePath", () => {
  it("widens the table-heavy work screens, with or without the trailing slash", () => {
    for (const p of [
      "/clerking/",
      "/invoices",
      "/invoices/",
      "/bidders/",
      "/lots/",
      "/consignors/",
      "/reports/",
      "/directory/",
      "/admin/",
    ]) {
      expect(isWideWorkspacePath(p)).toBe(true);
    }
  });

  it("keeps reading and form pages narrow", () => {
    for (const p of [
      "/settings/",
      "/help/",
      "/events/",
      "/dashboard/",
      "/announcements/",
      "/",
      "",
      null,
      undefined,
    ]) {
      expect(isWideWorkspacePath(p)).toBe(false);
    }
  });

  it("does not match a section name that only starts the same way", () => {
    expect(isWideWorkspacePath("/lotsofthings/")).toBe(false);
  });
});

describe("contentMaxWidthClass", () => {
  it("returns a Tailwind max-width class", () => {
    expect(contentMaxWidthClass("/invoices/")).toBe("max-w-screen-2xl");
    expect(contentMaxWidthClass("/settings/")).toBe("max-w-6xl");
  });
});
