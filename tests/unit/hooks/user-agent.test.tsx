import React from "react";
import { renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import useUserAgent from "../../../hooks/userAgent";

describe("useUserAgent migration baseline", () => {
    it("keeps every state null before client effects", () => {
        const Probe = () => <span>{JSON.stringify(useUserAgent())}</span>;
        const html = renderToString(<Probe />);
        expect(html).toContain("&quot;isMobile&quot;:null");
        expect(html).toContain("&quot;userAgent&quot;:null");
        expect(html).toContain("&quot;isIOS&quot;:null");
        expect(html).toContain("&quot;isStandalone&quot;:null");
        expect(html).toContain("&quot;userAgentString&quot;:null");
    });
    it.each([
        ["Android SamsungBrowser Chrome Safari", "SamsungBrowser", true, false],
        ["Android Firefox Chrome Safari", "Firefox", true, false],
        ["iPhone FxiOS Safari", "FirefoxiOS", true, true],
        ["iPad CriOS Chrome Safari", "ChromeiOS", true, true],
        ["Chrome Safari", "Chrome", false, false],
        ["iPod Safari", "Safari", true, true],
        ["other", "unknown", false, false],
    ])(
        "detects %s in the original precedence order",
        (agent, browser, mobile, ios) => {
            vi.spyOn(navigator, "userAgent", "get").mockReturnValue(agent);
            const { result } = renderHook(() => useUserAgent());
            expect(result.current).toEqual({
                isMobile: mobile,
                userAgent: browser,
                isIOS: ios,
                isStandalone: null,
                userAgentString: agent,
            });
        }
    );
    it("sets standalone only for an installed app, without normalizing null to false", () => {
        vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
            matches: query === "(display-mode: standalone)",
            media: query,
            onchange: null,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            addListener: vi.fn(),
            removeListener: vi.fn(),
            dispatchEvent: vi.fn(() => true),
        }));
        const { result } = renderHook(() => useUserAgent());
        expect(result.current.isStandalone).toBe(true);
    });
});
