import test from "node:test";
import assert from "node:assert/strict";
import { normalizePhone, isSmsCode } from "../lib/auth-phone.ts";

test("SA local and international phone formats normalize to the same E.164 number", () => {
  for (const value of ["082 123 4567", "(082) 123-4567", "+27 82 123 4567", "27821234567", "0027821234567"]) {
    assert.equal(normalizePhone(value), "+27821234567");
  }
  assert.equal(normalizePhone("+44 7700 900123"), "+447700900123");
});

test("invalid, ambiguous and malformed numbers are rejected", () => {
  for (const value of ["", "082123", "1234567890", "+270821234567", "+278212345678", "+2782123456", "+27012345678", "082-ABC-4567", "++27821234567", "+0123456789"]) {
    assert.equal(normalizePhone(value), null, value);
  }
});

test("only six-digit SMS codes are accepted, including leading zeroes", () => {
  assert.equal(isSmsCode("012345"), true);
  for (const code of ["12345", "1234567", "123 45", "123abc", ""]) assert.equal(isSmsCode(code), false);
});
