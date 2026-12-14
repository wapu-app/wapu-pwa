import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import NewInfoCard from "../../../components/NewInfoCard/NewInfoCard";
import { renderWithTamagui } from "../../test-utils";

const mocks = vi.hoisted(() => ({ user: {}, getUser: vi.fn() }));

vi.mock("../../../context/userContext", () => ({
    useUserContext: () => ({ getUser: mocks.getUser, user: mocks.user }),
}));
vi.mock("../../../components/Burger/index", () => ({ default: () => null }));
vi.mock("../../../components/CurrencySelect", () => ({
    CurrencySelect: ({ items, onChange }) =>
        items.map((item, index) => (
            <button key={item.id} onClick={() => onChange(index)}>
                {item.name}
            </button>
        )),
}));

const setHidden = (hidden) =>
    Object.defineProperty(document, "hidden", { configurable: true, value: hidden });
const setOnline = (online) =>
    Object.defineProperty(navigator, "onLine", { configurable: true, value: online });

describe("NewInfoCard — home auto refresh", () => {
    beforeEach(() => {
        mocks.user = { usdtBalance: 10, combinedBalance: 1000, rateUsdtBrlSell: "5.00" };
        mocks.getUser.mockReset();
    });

    afterEach(() => {
        vi.useRealTimers();
        setHidden(false);
        setOnline(true);
    });

    it("refreshes every minute only while visible and online, and stops on unmount", () => {
        vi.useFakeTimers();
        const { unmount } = renderWithTamagui(<NewInfoCard />);
        expect(mocks.getUser).toHaveBeenCalledTimes(1);
        expect(mocks.getUser).toHaveBeenLastCalledWith();

        act(() => vi.advanceTimersByTime(60_000));
        expect(mocks.getUser).toHaveBeenCalledTimes(2);
        expect(mocks.getUser).toHaveBeenLastCalledWith({ background: true });

        setHidden(true);
        act(() => vi.advanceTimersByTime(60_000));
        expect(mocks.getUser).toHaveBeenCalledTimes(2);

        setHidden(false);
        setOnline(false);
        act(() => vi.advanceTimersByTime(60_000));
        expect(mocks.getUser).toHaveBeenCalledTimes(2);

        setOnline(true);
        unmount();
        act(() => vi.advanceTimersByTime(60_000));
        expect(mocks.getUser).toHaveBeenCalledTimes(2);
    });

    it("shows the refreshed balance in the currency the user selected", () => {
        const { rerender } = renderWithTamagui(<NewInfoCard />);
        fireEvent.click(screen.getByRole("button", { name: "ARS" }));
        expect(screen.getByText("$1,000.00")).toBeInTheDocument();

        mocks.user = { ...mocks.user, combinedBalance: 2000 };
        rerender(<NewInfoCard />);
        expect(screen.getByText("$2,000.00")).toBeInTheDocument();
    });
});
