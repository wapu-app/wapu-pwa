import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import NewTabLink from "../../../components/NewTabLink";

describe("NewTabLink", () => {
    it("keeps the destination, new-tab safety attributes, class and children", () => {
        render(
            <NewTabLink href="https://example.com" className="social">
                <span>Community</span>
            </NewTabLink>
        );
        const link = screen.getByRole("link", { name: "Community" });
        expect(link).toHaveAttribute("href", "https://example.com");
        expect(link).toHaveAttribute("target", "_blank");
        expect(link).toHaveAttribute("rel", "noopener noreferrer");
        expect(link).toHaveClass("social");
    });
    it("leaves the optional class absent", () => {
        render(<NewTabLink href="/swaps">Swaps</NewTabLink>);
        expect(screen.getByRole("link")).not.toHaveAttribute("class");
    });
});
