import type {
    AmountUnit,
    ConvertedAmount,
    CryptoCurrency,
    DepositQuoteInput,
    ExchangeRate,
    FiatCurrency,
    FiatQuoteInput,
    MaxFiatInput,
    NumericInput,
    Quote,
    QuoteInput,
    Rates,
} from "./exchangeCalculator.types";

// Pure client-side helpers mirroring the backend quote in
// app_backend/.../direct_fiat_payment_service.py::calculate_quote (everything
// denominated through USDT; BTC/Lightning total converts to sats via ceil).
// Reference: 25000 ARS -> funding 16.68 USDT, fee 0.83, total 17.51, 27433 sats.
//
// NOTE: feeFraction is the user's real discounted rate (get_fee_with_discount,
// users_api.py), same as the backend. Only expected divergence: round2() here
// is half-up vs Python's half-to-even round(x,2), so a figure can differ by
// <=0.01 USDT — acceptable for an estimate; the tentative created at
// transaction time is authoritative.

const FIAT_TO_PAIR: Record<FiatCurrency, string> = {
    ARS: "USDT/ARS",
    BRL: "USDT/BRL",
};

// Which fiat currencies each funding crypto can settle against.
const CRYPTO_TO_FIATS: Partial<Record<string, FiatCurrency[]>> = {
    USDT: ["ARS", "BRL"],
    BTC: ["ARS"],
};

const BTC_USD_PAIR = "BTC/USD";
const SATS_PER_BTC = 100_000_000;

const round2 = (n: number) => Math.round(n * 100) / 100;

// Finds a rate object ({ pair, buy, sell }) by pair. `rates` may be undefined
// while getUser() is still resolving, hence the array guard — returns null so
// callers render an empty state instead of crashing.
export const findRate = (rates: Rates, pair: string): ExchangeRate | null => {
    if (!Array.isArray(rates)) {
        return null;
    }
    return rates.find((rate) => rate.pair === pair) || null;
};

export const getFiatOptionsForCrypto = (
    cryptoCurrency: string
): FiatCurrency[] => {
    return CRYPTO_TO_FIATS[cryptoCurrency] || [];
};

// Resolves and validates every rate/fee needed for a quote. Returns null when
// anything required is missing or non-positive (so the UI shows "---").
type ResolvedInputs =
    | {
          cryptoCurrency: "BTC";
          exchangeRate: number;
          feeFraction: number;
          btcUsdRate: number;
      }
    | {
          cryptoCurrency: "USDT";
          exchangeRate: number;
          feeFraction: number;
          btcUsdRate: null;
      };

const resolveInputs = ({
    rates,
    cryptoCurrency,
    fiatCurrency,
    feeFraction,
}: QuoteInput): ResolvedInputs | null => {
    const pairRate = findRate(rates, FIAT_TO_PAIR[fiatCurrency]);
    const exchangeRate =
        pairRate && typeof pairRate.buy === "number" ? pairRate.buy : null;
    const validFee =
        typeof feeFraction === "number" && Number.isFinite(feeFraction);

    if (!(exchangeRate !== null && exchangeRate > 0) || !validFee) {
        return null;
    }

    if (cryptoCurrency === "BTC") {
        const btc = findRate(rates, BTC_USD_PAIR);
        const btcUsdRate =
            btc && typeof btc.buy === "number" && btc.buy > 0 ? btc.buy : null;
        if (btcUsdRate === null) {
            return null;
        }
        return { cryptoCurrency, exchangeRate, feeFraction, btcUsdRate };
    }

    return { cryptoCurrency, exchangeRate, feeFraction, btcUsdRate: null };
};

// Given the pre-fee funding amount in USDT, derive the full breakdown. This is
// the single source of truth both directions funnel into.
const buildQuote = ({
    fundingUsdt,
    ...inputs
}: ResolvedInputs & {
    fundingUsdt: number;
}): Quote => {
    const { exchangeRate, feeFraction } = inputs;
    const feeUsdt = round2(fundingUsdt * feeFraction);
    const totalUsdt = round2(fundingUsdt + feeUsdt);
    const fiatAmount = round2(fundingUsdt * exchangeRate);

    const quote = {
        cryptoCurrency: inputs.cryptoCurrency,
        exchangeRate,
        fundingUsdt,
        feeUsdt,
        totalUsdt,
        fiatAmount,
    };

    if (inputs.cryptoCurrency === "BTC") {
        return {
            ...quote,
            cryptoCurrency: inputs.cryptoCurrency,
            btcUsdRate: inputs.btcUsdRate,
            // Deposit is shown pre-fee (funding); Total required uses the total.
            fundingSat: Math.ceil(
                (fundingUsdt / inputs.btcUsdRate) * SATS_PER_BTC
            ),
            // totalSat matches the backend's funding_amount_sat (derived from total).
            totalSat: Math.ceil((totalUsdt / inputs.btcUsdRate) * SATS_PER_BTC),
        };
    }

    return { ...quote, cryptoCurrency: inputs.cryptoCurrency };
};

// Forward: the user typed the fiat amount to cover.
//   funding = round(fiat / rate, 2)
export const estimateFromFiat = ({
    fiatAmount,
    rates,
    cryptoCurrency,
    fiatCurrency,
    feeFraction,
}: FiatQuoteInput): Quote | null => {
    const inputs = resolveInputs({
        rates,
        cryptoCurrency,
        fiatCurrency,
        feeFraction,
    });
    const amount = parseFloat(String(fiatAmount));
    if (!inputs || !(Number.isFinite(amount) && amount > 0)) {
        return null;
    }

    const fundingUsdt = round2(amount / inputs.exchangeRate);
    if (!(fundingUsdt > 0)) {
        return null;
    }
    return buildQuote({ fundingUsdt, ...inputs });
};

// Reverse: the user typed the crypto amount to deposit (the pre-fee funding).
//   USDT -> the input IS fundingUsdt.
//   BTC  -> the input is in sats; fundingUsdt = (sats / 1e8) * btcUsd.
export const estimateFromDeposit = ({
    depositAmount,
    rates,
    cryptoCurrency,
    fiatCurrency,
    feeFraction,
}: DepositQuoteInput): Quote | null => {
    const inputs = resolveInputs({
        rates,
        cryptoCurrency,
        fiatCurrency,
        feeFraction,
    });
    const amount = parseFloat(String(depositAmount));
    if (!inputs || !(Number.isFinite(amount) && amount > 0)) {
        return null;
    }

    const fundingUsdt =
        inputs.cryptoCurrency === "BTC"
            ? round2((amount / SATS_PER_BTC) * inputs.btcUsdRate)
            : round2(amount);
    if (!(fundingUsdt > 0)) {
        return null;
    }
    return buildQuote({ fundingUsdt, ...inputs });
};

// Largest whole fiat amount whose forward quote fits inside `balanceUsdt`.
// Search the rounded quote itself: algebraically inverting the fee can miss
// affordable funding cents and the top of a fiat-to-funding rounding plateau.
export const maxFiatFromBalance = ({
    balanceUsdt,
    rates,
    fiatCurrency,
    feeFraction,
}: MaxFiatInput): number | null => {
    const inputs = resolveInputs({
        rates,
        cryptoCurrency: "USDT",
        fiatCurrency,
        feeFraction,
    });
    const balance = parseFloat(String(balanceUsdt));
    if (!inputs || !(Number.isFinite(balance) && balance > 0)) {
        return null;
    }

    if (inputs.feeFraction <= -1 || !Number.isFinite(inputs.exchangeRate)) {
        return null;
    }

    // Allow a cent for rounding the fee/total and another for rounding funding.
    // This keeps the upper bound above every affordable forward quote.
    const upperBound = Math.floor(
        ((balance + 0.01) / (1 + inputs.feeFraction) + 0.01) *
            inputs.exchangeRate
    );
    if (!Number.isSafeInteger(upperBound)) {
        return null;
    }

    let low = 1;
    let high = upperBound;
    let maximum: number | null = null;
    while (low <= high) {
        const fiatAmount = low + Math.floor((high - low) / 2);
        const quote = estimateFromFiat({
            fiatAmount: String(fiatAmount),
            rates,
            cryptoCurrency: "USDT",
            fiatCurrency,
            feeFraction,
        });
        if (!quote || quote.totalUsdt <= balance) {
            // Tiny fiat amounts may round to zero funding (no quote). Larger
            // candidates can still produce a positive, affordable quote.
            if (quote) {
                maximum = fiatAmount;
            }
            low = fiatAmount + 1;
        } else {
            high = fiatAmount - 1;
        }
    }
    return maximum;
};

// Fee-free USDT -> sats. Mirrors buildQuote's sat leg exactly (round2 on the
// USDT side, ceil on the sat side) so a USD-denominated amount lands on the
// same integer the BTC quote would produce.
export const usdtToSats = (
    usdtAmount: NumericInput,
    rates: Rates
): number | null => {
    const btc = findRate(rates, BTC_USD_PAIR);
    const btcUsdRate =
        btc && typeof btc.buy === "number" && btc.buy > 0 ? btc.buy : null;
    const amount = parseFloat(String(usdtAmount));
    if (btcUsdRate === null || !(Number.isFinite(amount) && amount > 0)) {
        return null;
    }
    return Math.ceil((round2(amount) / btcUsdRate) * SATS_PER_BTC);
};

// The units an amount field can be denominated in.
export const AMOUNT_UNITS: AmountUnit[] = ["ARS", "USD", "SAT"];

// Converts one typed amount, in whichever unit the user picked, into all three
// figures at once. Fee-free: feeFraction 0 collapses feeUsdt to 0 and leaves
// fundingUsdt / fundingSat / fiatAmount untouched (fees belong to send-fiat).
// Returns null when a rate is missing or the amount does not resolve to a
// positive quote, so callers render an empty state instead of NaN.
//
// "USD" is the USDT leg — there is no ARS/USD pair, everything pivots on USDT.
export const convertAmount = (
    value: NumericInput,
    unit: AmountUnit,
    rates: Rates
): ConvertedAmount | null => {
    const base = { rates, fiatCurrency: "ARS" as const, feeFraction: 0 };

    if (unit === "SAT") {
        const quote = estimateFromDeposit({
            depositAmount: value,
            cryptoCurrency: "BTC",
            ...base,
        });
        // sat is what the user typed, not a round-trip of it.
        return quote
            ? {
                  sat: Math.round(parseFloat(String(value))),
                  usdt: quote.fundingUsdt,
                  ars: quote.fiatAmount,
              }
            : null;
    }

    if (unit === "ARS") {
        const quote = estimateFromFiat({
            fiatAmount: value,
            cryptoCurrency: "BTC",
            ...base,
        });
        return quote?.cryptoCurrency === "BTC"
            ? {
                  sat: quote.fundingSat,
                  usdt: quote.fundingUsdt,
                  ars: quote.fiatAmount,
              }
            : null;
    }

    const quote = estimateFromDeposit({
        depositAmount: value,
        cryptoCurrency: "USDT",
        ...base,
    });
    const sat = usdtToSats(value, rates);
    return quote && sat !== null
        ? { sat, usdt: quote.fundingUsdt, ars: quote.fiatAmount }
        : null;
};

const isFiniteNumber = (value: NumericInput): value is number =>
    Number.isFinite(value);

// Trims trailing zeros for display inside an editable field: 16.68, 25000, 27433.
export const formatAmount = (n: NumericInput) => {
    if (!isFiniteNumber(n)) {
        return "";
    }
    return String(parseFloat(n.toFixed(2)));
};

export const formatUsdt = (n: NumericInput) =>
    isFiniteNumber(n) ? n.toFixed(2) : "";

export const formatSats = (n: NumericInput) =>
    isFiniteNumber(n) ? Math.round(n).toLocaleString("en-US") : "";

export const satsToBtc = (sats: NumericInput) =>
    isFiniteNumber(sats) ? (sats / SATS_PER_BTC).toFixed(8) : "";
