export type CryptoCurrency = "BTC" | "USDT";
export type FiatCurrency = "ARS" | "BRL";
export type AmountUnit = "ARS" | "USD" | "SAT";
export type NumericInput = number | string | null | undefined;

// The API may omit a leg or return a non-numeric value; quote helpers validate it.
export type ExchangeRate = {
    pair: string;
    buy?: number | string | null;
    sell?: number | string | null;
};
export type Rates = readonly ExchangeRate[] | null | undefined;
export type QuoteInput = {
    rates?: Rates;
    cryptoCurrency: CryptoCurrency;
    fiatCurrency: FiatCurrency;
    feeFraction?: number | null;
};
export type FiatQuoteInput = QuoteInput & { fiatAmount: NumericInput };
export type DepositQuoteInput = QuoteInput & { depositAmount: NumericInput };
export type MaxFiatInput = Omit<QuoteInput, "cryptoCurrency"> & {
    balanceUsdt: NumericInput;
};

type QuoteAmounts = {
    exchangeRate: number;
    fundingUsdt: number;
    feeUsdt: number;
    totalUsdt: number;
    fiatAmount: number;
};
export type UsdtQuote = QuoteAmounts & { cryptoCurrency: "USDT" };
export type BtcQuote = QuoteAmounts & {
    cryptoCurrency: "BTC";
    btcUsdRate: number;
    fundingSat: number;
    totalSat: number;
};
export type Quote = UsdtQuote | BtcQuote;
export type ConvertedAmount = { sat: number; usdt: number; ars: number };
