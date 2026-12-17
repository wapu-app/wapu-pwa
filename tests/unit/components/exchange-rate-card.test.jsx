import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import ExchangeRateCard from "../../../components/ExchangeRateCard/ExchangeRateCard";
import { renderWithTamagui } from "../../test-utils";

vi.mock("../../../context/userContext", () => ({
    useUserContext: () => ({ user: { rateUsdtArsBuy: "1200" } }),
}));

describe("ExchangeRateCard", () => {
    it("opens the calculator from the Rates button", () => {
        const onPress = vi.fn();
        renderWithTamagui(<ExchangeRateCard onPress={onPress} />);

        fireEvent.click(screen.getByRole("button", { name: "Rates" }));

        expect(onPress).toHaveBeenCalled();
        expect(screen.queryByText("Buy Price")).not.toBeInTheDocument();
    });
});
