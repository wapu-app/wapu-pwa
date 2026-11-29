import { expectTypeOf } from "vitest";
import useAmountNumpad from "../../hooks/useAmountNumpad";
import type { AmountNumpadState } from "../../hooks/useAmountNumpad";

expectTypeOf<
    ReturnType<typeof useAmountNumpad>
>().toEqualTypeOf<AmountNumpadState>();
expectTypeOf<AmountNumpadState["numpadAvailable"]>().toEqualTypeOf<boolean>();
expectTypeOf<AmountNumpadState["numpadActive"]>().toEqualTypeOf<boolean>();
expectTypeOf<AmountNumpadState["toggleNumpad"]>().toEqualTypeOf<() => void>();
