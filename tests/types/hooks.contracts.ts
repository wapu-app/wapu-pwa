import type React from "react";
import BuyBitcoinCard from "../../components/BuyBitcoinCard/BuyBitcoinCard";
import NewTabLink from "../../components/NewTabLink";
import useUserAgent from "../../hooks/userAgent";
import type { Browser, UserAgentState } from "../../hooks/userAgent";
import { expectTypeOf } from "vitest";
import useAmountNumpad from "../../hooks/useAmountNumpad";
import type { AmountNumpadState } from "../../hooks/useAmountNumpad";

expectTypeOf<
    ReturnType<typeof useAmountNumpad>
>().toEqualTypeOf<AmountNumpadState>();
expectTypeOf<AmountNumpadState["numpadAvailable"]>().toEqualTypeOf<boolean>();
expectTypeOf<AmountNumpadState["numpadActive"]>().toEqualTypeOf<boolean>();
expectTypeOf<AmountNumpadState["toggleNumpad"]>().toEqualTypeOf<() => void>();

expectTypeOf<ReturnType<typeof useUserAgent>>().toEqualTypeOf<UserAgentState>();
expectTypeOf<UserAgentState["userAgent"]>().toEqualTypeOf<Browser | null>();
expectTypeOf<UserAgentState["isMobile"]>().toEqualTypeOf<boolean | null>();
expectTypeOf<UserAgentState["isIOS"]>().toEqualTypeOf<boolean | null>();
expectTypeOf<UserAgentState["isStandalone"]>().toEqualTypeOf<boolean | null>();
expectTypeOf<UserAgentState["userAgentString"]>().toEqualTypeOf<
    string | null
>();

expectTypeOf(NewTabLink).toBeFunction();
expectTypeOf<
    React.ComponentProps<typeof NewTabLink>["href"]
>().toEqualTypeOf<string>();
expectTypeOf(BuyBitcoinCard).toBeFunction();
