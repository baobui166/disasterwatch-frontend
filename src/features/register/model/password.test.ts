import { expect, test } from "vitest";
import { passwordIssue } from "./password";

// The same cases as the backend's auth.validation tests: both sides must agree.
const EMAIL = "an.nguyen@gmail.com";

test("accepts a password with all four kinds of character", () => {
  expect(passwordIssue("Demo@123", EMAIL)).toBeNull();
});

test("counts Vietnamese letters with accents as letters", () => {
  expect(passwordIssue("Mật@khẩu1", EMAIL)).toBeNull();
});

test.each(["demo@1234", "DEMO@1234", "Demo@abcd", "Demo12345", "Demo 1234"])(
  "%s is missing a kind of character",
  (password) => {
    expect(passwordIssue(password, EMAIL)).toBe("password.rules");
  },
);

test("rejects the part of the email before the @, in any case", () => {
  expect(passwordIssue("An.nguyen1!", EMAIL)).toBe("password.containsEmail");
  expect(passwordIssue("xxAN.NGUYENxx1!", EMAIL)).toBe("password.containsEmail");
});

test("rejects the whole email", () => {
  expect(passwordIssue("Xan.nguyen@gmail.com1", EMAIL)).toBe("password.containsEmail");
});

test("ignores a part before the @ shorter than 3 characters", () => {
  expect(passwordIssue("Ab@12345", "ab@x.com")).toBeNull();
});
