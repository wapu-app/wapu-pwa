import { describe, expect, it } from "vitest";
import {
    AMOUNT_UNITS,
    convertAmount,
    estimateFromDeposit,
    estimateFromFiat,
    findRate,
    formatAmount,
    formatSats,
    formatUsdt,
    getFiatOptionsForCrypto,
    satsToBtc,
    usdtToSats,
} from "../../../utils/exchangeCalculator";

const rates = [
    { pair: "USDT/ARS", buy: 1500, sell: 1600 },
    { pair: "USDT/BRL", buy: 5, sell: 5.2 },
    { pair: "BTC/USD", buy: 60000, sell: 61000 },
];
const base = {
    rates,
    cryptoCurrency: "USDT" as const,
    fiatCurrency: "ARS" as const,
    feeFraction: 0.05,
};

describe("quote migration behavioral baseline", () => {
    it("keeps ARS rounding, fees, numeric and textual input identical", () => {
        const expected = {
            cryptoCurrency: "USDT",
            exchangeRate: 1500,
            fundingUsdt: 16.67,
            feeUsdt: 0.83,
            totalUsdt: 17.5,
            fiatAmount: 25005,
        };
        expect(estimateFromFiat({ ...base, fiatAmount: "25000" })).toEqual(
            expected
        );
        expect(estimateFromFiat({ ...base, fiatAmount: 25000 })).toEqual(
            expected
        );
        expect(
            estimateFromDeposit({ ...base, depositAmount: "16.68" })
        ).toEqual({
            ...expected,
            fundingUsdt: 16.68,
            totalUsdt: 17.51,
            fiatAmount: 25020,
        });
    });
    it("keeps BRL quotes in both directions", () => {
        const options = { ...base, fiatCurrency: "BRL" as const };
        expect(estimateFromFiat({ ...options, fiatAmount: 25000 })).toEqual({
            cryptoCurrency: "USDT",
            exchangeRate: 5,
            fundingUsdt: 5000,
            feeUsdt: 250,
            totalUsdt: 5250,
            fiatAmount: 25000,
        });
        expect(
            estimateFromDeposit({ ...options, depositAmount: 16.68 })
        ).toEqual({
            cryptoCurrency: "USDT",
            exchangeRate: 5,
            fundingUsdt: 16.68,
            feeUsdt: 0.83,
            totalUsdt: 17.51,
            fiatAmount: 83.4,
        });
    });
    it("keeps BTC ceil and the original floating-point rounding in both directions", () => {
        const options = { ...base, cryptoCurrency: "BTC" as const };
        expect(estimateFromFiat({ ...options, fiatAmount: 25000 })).toEqual({
            cryptoCurrency: "BTC",
            exchangeRate: 1500,
            fundingUsdt: 16.67,
            feeUsdt: 0.83,
            totalUsdt: 17.5,
            fiatAmount: 25005,
            btcUsdRate: 60000,
            fundingSat: 27784,
            totalSat: 29167,
        });
        expect(
            estimateFromDeposit({ ...options, depositAmount: 27433 })
        ).toEqual({
            cryptoCurrency: "BTC",
            exchangeRate: 1500,
            fundingUsdt: 16.46,
            feeUsdt: 0.82,
            totalUsdt: 17.28,
            fiatAmount: 24690,
            btcUsdRate: 60000,
            fundingSat: 27434,
            totalSat: 28800,
        });
    });
    it.each(["", "invalid", null, undefined, 0, -1, Infinity, NaN])(
        "keeps %j amounts empty",
        (amount) => {
            expect(
                estimateFromFiat({ ...base, fiatAmount: amount })
            ).toBeNull();
            expect(
                estimateFromDeposit({ ...base, depositAmount: amount })
            ).toBeNull();
            expect(usdtToSats(amount, rates)).toBeNull();
        }
    );
    it("preserves absent and invalid rates/fees and funding rounded to zero", () => {
        for (const missing of [null, undefined, []]) {
            expect(findRate(missing, "USDT/ARS")).toBeNull();
            expect(
                estimateFromFiat({ ...base, rates: missing, fiatAmount: 25000 })
            ).toBeNull();
        }
        for (const buy of [0, -1, null, "1500"]) {
            expect(
                estimateFromFiat({
                    ...base,
                    rates: [{ pair: "USDT/ARS", buy }],
                    fiatAmount: 25000,
                })
            ).toBeNull();
        }
        for (const feeFraction of [null, undefined, NaN, Infinity]) {
            expect(
                estimateFromFiat({ ...base, feeFraction, fiatAmount: 25000 })
            ).toBeNull();
        }
        expect(
            estimateFromFiat({
                ...base,
                cryptoCurrency: "BTC",
                rates: rates.slice(0, 2),
                fiatAmount: 25000,
            })
        ).toBeNull();
        expect(estimateFromFiat({ ...base, fiatAmount: 0.001 })).toBeNull();
        expect(
            estimateFromDeposit({ ...base, depositAmount: 0.001 })
        ).toBeNull();
    });
    it("keeps the supported fiat options, lookup and units", () => {
        expect(getFiatOptionsForCrypto("BTC")).toEqual(["ARS"]);
        expect(getFiatOptionsForCrypto("USDT")).toEqual(["ARS", "BRL"]);
        expect(findRate(rates, "USDT/ARS")).toBe(rates[0]);
        expect(findRate(rates, "missing")).toBeNull();
        expect(AMOUNT_UNITS).toEqual(["ARS", "USD", "SAT"]);
    });
    it("keeps fee-free conversions and the typed SAT amount rather than its round trip", () => {
        expect(convertAmount("25000", "ARS", rates)).toEqual({
            sat: 27784,
            usdt: 16.67,
            ars: 25005,
        });
        expect(convertAmount("16.68", "USD", rates)).toEqual({
            sat: 27800,
            usdt: 16.68,
            ars: 25020,
        });
        expect(convertAmount("27433", "SAT", rates)).toEqual({
            sat: 27433,
            usdt: 16.46,
            ars: 24690,
        });
        expect(convertAmount("16.68", "USD", [])).toBeNull();
        expect(usdtToSats(16.68, rates)).toBe(27800);
    });
    it("keeps formatting, integer rounding and missing display values", () => {
        expect(formatAmount(16.68)).toBe("16.68");
        expect(formatAmount(16)).toBe("16");
        expect(formatUsdt(16)).toBe("16.00");
        expect(formatSats(1234.6)).toBe("1,235");
        expect(satsToBtc(1234)).toBe("0.00001234");
        for (const invalid of [null, undefined, NaN, Infinity]) {
            for (const format of [
                formatAmount,
                formatUsdt,
                formatSats,
                satsToBtc,
            ])
                expect(format(invalid)).toBe("");
        }
    });
});
