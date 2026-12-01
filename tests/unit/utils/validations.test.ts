import { describe, expect, it } from "vitest";

import { isAnAuthablePage, isValidAmount } from "../../../utils/validations";

describe("isAnAuthablePage", () => {
    it("treats an unresolved pathname as public while the router hydrates", () => {
        expect(isAnAuthablePage(null)).toBe(false);
    });
});

describe("validation boundaries", () => {
    it.each(["", "0", "1.", "1.2", "1.23", "001.20"])(
        "accepts the editable amount %j",
        (value) => expect(isValidAmount(value)).toBe(true)
    );
    it.each(["-1", "1.234", ".5", "1,23", "abc", " "])(
        "rejects the invalid amount %j",
        (value) => expect(isValidAmount(value)).toBe(false)
    );
    it.each([null, undefined, "", "/login", "/swaps", "/newSignUp"])(
        "leaves the public pathname %j accessible",
        (pathname) => expect(isAnAuthablePage(pathname)).toBe(false)
    );
    it.each(["/home", "/newWithdrawal", "/login/", "/unknown"])(
        "protects the non-public pathname %j",
        (pathname) => expect(isAnAuthablePage(pathname)).toBe(true)
    );
});
