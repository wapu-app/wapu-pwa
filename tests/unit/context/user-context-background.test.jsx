import { act, render, screen } from "@testing-library/react";
import Cookies from "js-cookie";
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

    it("keeps the foreground redirect when a foreground call joins a pending refresh", async () => {
        await loadUser();
        mocks.fetchUserData.mockClear();
        let fail;
        mocks.fetchUserData.mockReturnValueOnce(new Promise((_, reject) => (fail = reject)));
        await act(async () => {
            const calls = [ctx.getUser({ background: true }), ctx.getUser()];
            fail(new Error("Failed to fetch"));
            await Promise.all(calls);
        });
        expect(mocks.fetchUserData).toHaveBeenCalledOnce();
        expect(mocks.push).toHaveBeenCalledExactlyOnceWith("/newSignUp");

        // The joined call must not turn later refreshes into foreground ones.
        mocks.push.mockClear();
        mocks.fetchUserData.mockRejectedValueOnce(new Error("Failed to fetch"));
        await act(() => ctx.getUser({ background: true }));
        expect(mocks.push).not.toHaveBeenCalled();
    });
});

// Real api and auth modules, only fetch is stubbed. There is no access_token
// cookie, so every /users/home call goes through /users/refresh first.
describe("getUser when the access token has to be refreshed", () => {
    const networkError = () => Promise.reject(new TypeError("Failed to fetch"));

    beforeEach(async () => {
        mocks.push.mockReset();
        mocks.fetchUserData.mockReset();
        vi.spyOn(console, "error").mockImplementation(() => {});
        await loadUser();
        const { fetchUserData } = await vi.importActual("../../../api/api");
        mocks.fetchUserData.mockImplementation(fetchUserData);
        Cookies.set("isLoggedIn", "true");
    });
    afterEach(() => {
        Cookies.remove("isLoggedIn");
        vi.unstubAllGlobals();
    });

    it.each([
        ["the network drops", networkError],
        ["a gateway answers with an error page", async () => ({ status: 502, json: async () => JSON.parse("<html>") })],
        ["the backend fails", async () => ({ status: 500, json: async () => ({ error: "boom" }) })],
    ])("keeps the page, the values and the session in background when %s", async (_, refresh) => {
        vi.stubGlobal("fetch", vi.fn(refresh));
        await act(() => ctx.getUser({ background: true }));
        expect(fetch).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("/users/refresh"), expect.anything());
        expect(mocks.push).not.toHaveBeenCalled();
        expect(ctx.user.usdtBalance).toBe(10);
        expect(Cookies.get("isLoggedIn")).toBe("true");
    });

    it("sends the user to signup in background when the backend rejects the session", async () => {
        // A dropped refresh first: its outcome must not leak into the next one.
        vi.stubGlobal("fetch", vi.fn(networkError));
        await act(() => ctx.getUser({ background: true }));
        vi.stubGlobal("fetch", vi.fn(async () => ({ status: 400, json: async () => ({ error: "Invalid refresh cookie" }) })));
        await act(() => ctx.getUser({ background: true }));
        expect(mocks.push).toHaveBeenCalledExactlyOnceWith("/newSignUp");
        expect(Cookies.get("isLoggedIn")).toBe("false");
    });

    it("still sends a foreground call to signup when the network drops", async () => {
        vi.stubGlobal("fetch", vi.fn(networkError));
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
