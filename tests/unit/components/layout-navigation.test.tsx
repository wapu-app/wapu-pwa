import { screen } from "@testing-library/react";
import Cookies from "js-cookie";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Layout } from "../../../components/layout";
import { isAuthExpired } from "../../../utils/auth";
import { renderWithTamagui } from "../../test-utils";

const mocks = vi.hoisted(() => ({
    pathname: "/home",
    push: vi.fn(),
    replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
    usePathname: () => mocks.pathname,
    useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
}));
vi.mock("next/router", () => ({
    useRouter: () => ({ push: mocks.push }),
}));
vi.mock("../../../components/Header", () => ({ Header: () => null }));
vi.mock("../../../components/HelpModal", () => ({ default: () => null }));
vi.mock("../../../context/userContext", () => ({
    useUserContext: () => ({
        helpModalState: false,
        setHelpModalState: vi.fn(),
        user: {},
    }),
}));
vi.mock("../../../utils/auth", () => ({
    getAccessToken: vi.fn(),
    isAuthExpired: vi.fn(),
    refreshAccessToken: vi.fn(),
}));
vi.mock("js-cookie", () => ({
    default: { get: vi.fn(), set: vi.fn() },
}));

describe("Layout bottom navigation", () => {
    beforeEach(() => {
        mocks.pathname = "/home";
        vi.mocked(Cookies.get).mockReturnValue("true");
        vi.mocked(isAuthExpired).mockReturnValue(false);
    });

    it("hides the bottom navigation on Profile without hiding its content", () => {
        mocks.pathname = "/profile";

        renderWithTamagui(<Layout>Profile content</Layout>);

        expect(screen.getByText("Profile content")).toBeInTheDocument();
        expect(
            screen.queryByRole("img", { name: "asset" })
        ).not.toBeInTheDocument();
    });

    it.each(["/home", "/innerTransfer"])(
        "keeps the bottom navigation on %s",
        (pathname) => {
            mocks.pathname = pathname;

            renderWithTamagui(<Layout>Page content</Layout>);

            expect(
                screen.getByRole("img", { name: "asset" })
            ).toBeInTheDocument();
        }
    );

    it("hides the navigation when entering Profile and restores it when leaving", () => {
        const rendered = renderWithTamagui(<Layout>Page content</Layout>);
        expect(screen.getByRole("img", { name: "asset" })).toBeInTheDocument();

        mocks.pathname = "/profile";
        rendered.rerender(<Layout>Profile content</Layout>);

        expect(
            screen.queryByRole("img", { name: "asset" })
        ).not.toBeInTheDocument();
        expect(screen.getByText("Profile content")).toBeInTheDocument();

        mocks.pathname = "/home";
        rendered.rerender(<Layout>Home content</Layout>);

        expect(screen.getByRole("img", { name: "asset" })).toBeInTheDocument();
    });
});
