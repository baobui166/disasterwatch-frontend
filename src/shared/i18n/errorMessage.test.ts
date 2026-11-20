import { afterAll, beforeAll, expect, test } from "vitest";
import { ApiError } from "@/shared/api";
import { errorMessage, i18n } from "@/shared/i18n";
import viErrors from "./locales/vi/errors.json";
import enErrors from "./locales/en/errors.json";

beforeAll(() => {
  // Error codes appear as the backend adds them; one stands in here.
  i18n.addResource("vi", "errors", "code.TEST_CODE", "Mã thử");
  i18n.addResource("en", "errors", "code.TEST_CODE", "Test code");
});

afterAll(async () => {
  await i18n.changeLanguage("vi");
});

const cases = [
  ["vi", viErrors, "Mã thử"],
  ["en", enErrors, "Test code"],
] as const;

test.each(cases)("%s: a known code wins over the status", async (lng, _texts, codeText) => {
  await i18n.changeLanguage(lng);
  expect(errorMessage(new ApiError({ status: 400, message: "x", code: "TEST_CODE" }))).toBe(
    codeText,
  );
});

test.each(cases)("%s: an unknown code falls back to the status text", async (lng, texts) => {
  await i18n.changeLanguage(lng);
  expect(errorMessage(new ApiError({ status: 429, message: "x", code: "NOT_TRANSLATED" }))).toBe(
    texts.status["429"],
  );
});

test.each(cases)("%s: status 0 says there is no connection", async (lng, texts) => {
  await i18n.changeLanguage(lng);
  expect(errorMessage(new ApiError({ status: 0, message: "Network Error" }))).toBe(
    texts.status["0"],
  );
});

test.each(cases)("%s: anything else gets the generic text", async (lng, texts) => {
  await i18n.changeLanguage(lng);
  expect(errorMessage(new Error("boom"))).toBe(texts.status.unknown);
  expect(errorMessage(new ApiError({ status: 418, message: "teapot" }))).toBe(texts.status.unknown);
});
