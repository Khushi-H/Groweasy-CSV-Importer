import { describe, it, expect } from "vitest";
import { normalizeAiRecord, isImportable } from "../utils/validate";

describe("normalizeAiRecord", () => {
  it("fills every CRM field and defaults missing ones to empty string", () => {
    const record = normalizeAiRecord({ name: "Jane Doe", email: "jane@example.com" });
    expect(record.name).toBe("Jane Doe");
    expect(record.email).toBe("jane@example.com");
    expect(record.city).toBe("");
    expect(record.crm_status).toBe("");
  });

  it("blanks out a crm_status value outside the allowed enum", () => {
    const record = normalizeAiRecord({ crm_status: "NOT_A_REAL_STATUS" });
    expect(record.crm_status).toBe("");
  });

  it("keeps a valid crm_status value", () => {
    const record = normalizeAiRecord({ crm_status: "SALE_DONE" });
    expect(record.crm_status).toBe("SALE_DONE");
  });

  it("blanks out an unrecognized data_source", () => {
    const record = normalizeAiRecord({ data_source: "some_random_project" });
    expect(record.data_source).toBe("");
  });

  it("escapes raw newlines so the record stays a single CSV row", () => {
    const record = normalizeAiRecord({ crm_note: "Line one\nLine two" });
    expect(record.crm_note).toBe("Line one\\nLine two");
  });

  it("normalizes a parseable date to a Date-constructible string", () => {
    const record = normalizeAiRecord({ created_at: "May 13 2026 2:20 PM" });
    expect(Number.isNaN(new Date(record.created_at).getTime())).toBe(false);
  });

  it("leaves an unparseable date string untouched rather than inventing one", () => {
    const record = normalizeAiRecord({ created_at: "not-a-date-at-all!!" });
    expect(record.created_at).toBe("not-a-date-at-all!!");
  });
});

describe("isImportable", () => {
  it("is importable with only an email", () => {
    expect(isImportable(normalizeAiRecord({ email: "a@b.com" }))).toBe(true);
  });

  it("is importable with only a mobile number", () => {
    expect(
      isImportable(normalizeAiRecord({ mobile_without_country_code: "9876543210" }))
    ).toBe(true);
  });

  it("is not importable with neither email nor mobile", () => {
    expect(isImportable(normalizeAiRecord({ name: "No Contact" }))).toBe(false);
  });
});
