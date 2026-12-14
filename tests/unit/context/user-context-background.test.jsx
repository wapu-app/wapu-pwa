import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import NewInfoCard from "../../../components/NewInfoCard/NewInfoCard";
import { UserContextProvider, useUserContext } from "../../../context/userContext";
import { renderWithTamagui } from "../../test-utils";

const mocks = vi.hoisted(() => ({ push: vi.fn(), fetchUserData: vi.fn() }));

vi.mock("next/navigation", () => ({
    usePathname: () => "/home",
    useRouter: () => ({ push: mocks.push }),
}));
vi.mock("../../../utils/validations", () => ({ isAnAuthablePage: () => true }));
vi.mock("../../../api/api", () => ({ fetchUserData: mocks.fetchUserData }));
vi.mock("../../../components/Burger/index", () => ({ default: () => null }));

const home = (usdtBalance) => ({ status: 200, data: { username: "ana", usdt_balance: usdtBalance } });

let ctx;
function Probe() {
    ctx = useUserContext();
    return null;
}

async function loadUser() {
    render(
        <UserContextProvider>
            <Probe />
        </UserContextProvider>
    );
    mocks.fetchUserData.mockResolvedValueOnce(home(10));
    await act(() => ctx.getUser());
    expect(ctx.user.usdtBalance).toBe(10);
}

describe("getUser({ background: true })", () => {
    beforeEach(() => {
        mocks.push.mockReset();
        mocks.fetchUserData.mockReset();
        vi.spyOn(console, "error").mockImplementation(() => {});
    });

    it("applies a successful refresh", async () => {
        await loadUser();
        mocks.fetchUserData.mockResolvedValueOnce(home(25));
        await act(() => ctx.getUser({ background: true }));
        expect(ctx.user.usdtBalance).toBe(25);
    });

    it.each([
        ["a network error", () => Promise.reject(new Error("Failed to fetch"))],
        ["a server error", () => Promise.resolve({ status: 500, data: { error: "boom" } })],
    ])("keeps the last values and the page on %s", async (_, response) => {
        await loadUser();
        mocks.fetchUserData.mockImplementationOnce(response);
        await act(() => ctx.getUser({ background: true }));
        expect(ctx.user.usdtBalance).toBe(10);
        expect(mocks.push).not.toHaveBeenCalled();
    });

    it("still sends an expired session to signup", async () => {
        await loadUser();
        mocks.fetchUserData.mockResolvedValueOnce({ status: 401, data: {} });
        await act(() => ctx.getUser({ background: true }));
        expect(mocks.push).toHaveBeenCalledWith("/newSignUp");
    });

    it("leaves the foreground behaviour unchanged on a network error", async () => {
        await loadUser();
        mocks.fetchUserData.mockRejectedValueOnce(new Error("Failed to fetch"));
        await act(() => ctx.getUser());
        expect(mocks.push).toHaveBeenCalledWith("/newSignUp");
    });
});

describe("home balance card with the real context", () => {
    afterEach(() => vi.useRealTimers());

    it("shows each minute's refreshed balance", async () => {
        vi.useFakeTimers();
        mocks.fetchUserData
            .mockResolvedValueOnce(home(10))
            .mockResolvedValueOnce(home(20))
            .mockResolvedValueOnce(home(30));
        await act(async () =>
            renderWithTamagui(
                <UserContextProvider>
                    <NewInfoCard />
                </UserContextProvider>
            )
        );
        expect(screen.getByText("$10.00")).toBeInTheDocument();

        await act(() => vi.advanceTimersByTimeAsync(60_000));
        expect(screen.getByText("$20.00")).toBeInTheDocument();

        await act(() => vi.advanceTimersByTimeAsync(60_000));
        expect(screen.getByText("$30.00")).toBeInTheDocument();
        expect(mocks.fetchUserData).toHaveBeenCalledTimes(3);
    });
});
