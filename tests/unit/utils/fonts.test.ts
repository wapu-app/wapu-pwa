import { expect, it } from "vitest";
import { GEIST, GEIST_MONO } from "../../../utils/fonts";

it("preserves the brand font families and fallbacks", () => {
    expect(GEIST).toBe(
        "'Geist', ui-sans-serif, system-ui, -apple-system, sans-serif"
    );
    expect(GEIST_MONO).toBe(
        "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace"
    );
});
