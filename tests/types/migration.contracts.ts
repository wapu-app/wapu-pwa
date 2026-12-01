import { expectTypeOf } from "vitest";
import { GEIST, GEIST_MONO } from "../../utils/fonts";
import { isAnAuthablePage, isValidAmount } from "../../utils/validations";
import { amountSign, isNeutralTransaction } from "../../utils/transactionSign";
import type { TransactionPolarity } from "../../utils/transactionSign";

expectTypeOf(GEIST).toMatchTypeOf<string>();
expectTypeOf(GEIST_MONO).toMatchTypeOf<string>();
expectTypeOf<Parameters<typeof isValidAmount>[0]>().toEqualTypeOf<string>();
expectTypeOf<Parameters<typeof isAnAuthablePage>[0]>().toEqualTypeOf<
    string | null | undefined
>();
expectTypeOf<Parameters<typeof amountSign>[0]>().toEqualTypeOf<
    TransactionPolarity | null | undefined
>();
expectTypeOf<ReturnType<typeof amountSign>>().toEqualTypeOf<"+" | "-" | "">();
expectTypeOf<
    ReturnType<typeof isNeutralTransaction>
>().toEqualTypeOf<boolean>();
