import { expectTypeOf } from "vitest";
import {
    convertAmount,
    estimateFromFiat,
    maxFiatFromBalance,
} from "../../utils/exchangeCalculator";
import type {
    AmountUnit,
    BtcQuote,
    ConvertedAmount,
    FiatQuoteInput,
    NumericInput,
    Quote,
    UsdtQuote,
} from "../../utils/exchangeCalculator.types";

expectTypeOf<NumericInput>().toEqualTypeOf<
    string | number | null | undefined
>();
expectTypeOf<
    Parameters<typeof estimateFromFiat>[0]
>().toEqualTypeOf<FiatQuoteInput>();
expectTypeOf<
    ReturnType<typeof estimateFromFiat>
>().toEqualTypeOf<Quote | null>();
expectTypeOf<ReturnType<typeof maxFiatFromBalance>>().toEqualTypeOf<
    number | null
>();
expectTypeOf<Parameters<typeof convertAmount>[1]>().toEqualTypeOf<AmountUnit>();
expectTypeOf<
    ReturnType<typeof convertAmount>
>().toEqualTypeOf<ConvertedAmount | null>();
expectTypeOf<
    Extract<Quote, { cryptoCurrency: "BTC" }>
>().toEqualTypeOf<BtcQuote>();
expectTypeOf<
    Extract<Quote, { cryptoCurrency: "USDT" }>
>().toEqualTypeOf<UsdtQuote>();
expectTypeOf<BtcQuote["totalSat"]>().toEqualTypeOf<number>();
// USDT quotes must not pretend to carry Bitcoin-only fields.
expectTypeOf<"totalSat">().not.toMatchTypeOf<keyof UsdtQuote>();
