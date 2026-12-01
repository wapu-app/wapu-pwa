import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NewSendPage from "../../../pages/newSend";
import {
    sendFiat,
    getSettings,
    getTransactionTentativeAmount,
} from "../../../api/api";
import { getAccessToken } from "../../../utils/auth";
import { useUserContext } from "../../../context/userContext";
import { renderWithTamagui } from "../../test-utils";

const routerMock = vi.hoisted(() => ({
    back: vi.fn(),
    push: vi.fn(),
}));

vi.mock("next/router", () => ({
    useRouter: () => routerMock,
}));

vi.mock("../../../context/userContext", () => ({
    useUserContext: vi.fn(),
}));

vi.mock("../../../utils/auth", () => ({
    getAccessToken: vi.fn(),
}));

vi.mock("../../../api/api", () => ({
    getSettings: vi.fn(),
    getTransactionTentativeAmount: vi.fn(),
    sendFiat: vi.fn(),
}));

vi.mock("../../../components/ContactsList", () => ({
    default: () => null,
}));

vi.mock("../../../hooks/useAmountNumpad", () => ({
    default: () => ({
        numpadActive: false,
        numpadAvailable: false,
        toggleNumpad: vi.fn(),
    }),
}));

type SendFixture = {
    readonly combinedBalance: number;
    readonly fastFiatTransferFee: number | undefined;
    readonly fiatTransferFee: number | undefined;
    readonly mandatoryAliasValidation: boolean;
    readonly minPaymentAmountArs: number;
    readonly usdtBalance: number;
    readonly rateUsdtArsBuy: number;
    readonly rates: readonly {
        readonly pair: string;
        readonly buy: number;
        readonly sell: number;
    }[];
};

const defaultFixture: SendFixture = {
    combinedBalance: 5_000,
    fastFiatTransferFee: 0.04,
    fiatTransferFee: 0.02,
    mandatoryAliasValidation: false,
    minPaymentAmountArs: 500,
    usdtBalance: 100,
    rateUsdtArsBuy: 1_000,
    rates: [{ pair: "USDT/ARS", buy: 1_000, sell: 1_050 }],
};

function mockSendPage(fixture: SendFixture = defaultFixture): void {
    vi.mocked(useUserContext).mockReturnValue({
        user: {
            combinedBalance: fixture.combinedBalance,
            fastFiatTransferFee: fixture.fastFiatTransferFee,
            fiatTransferFee: fixture.fiatTransferFee,
            mandatoryAliasValidation: fixture.mandatoryAliasValidation,
            rateUsdtArsBuy: fixture.rateUsdtArsBuy,
            rates: fixture.rates,
            showRecentFavContacts: false,
            usdtBalance: fixture.usdtBalance,
        },
    });
    vi.mocked(getAccessToken).mockResolvedValue("access-token");
    vi.mocked(getSettings).mockResolvedValue({
        fast_fiat_transfer_fee: fixture.fastFiatTransferFee,
        fiat_transfer_fee: fixture.fiatTransferFee,
        min_payment_amount_ars: fixture.minPaymentAmountArs,
    });
    vi.mocked(getTransactionTentativeAmount).mockResolvedValue({
        data: {
            exchange_rate: 1_000,
            fee: 1.25,
            total_amount: 1.25,
            valid_cbu_alias: true,
        },
        status: 200,
    });
    vi.mocked(sendFiat).mockResolvedValue({
        data: { transaction_id: "fiat-tx-123" },
        status: 201,
    });
}

async function chooseFastSend(
    user: ReturnType<typeof userEvent.setup>
): Promise<void> {
    renderWithTamagui(<NewSendPage />);

    await waitFor(() => {
        expect(getSettings).toHaveBeenCalledOnce();
    });

    await user.click(screen.getByRole("button", { name: /fast send/i }));
}

describe("newSend ARS flow", () => {
    beforeEach(() => {
        routerMock.back.mockReset();
        routerMock.push.mockReset();
        mockSendPage();
    });

    it("requires a recipient before continuing when sending ARS", async () => {
        const user = userEvent.setup();

        await chooseFastSend(user);

        const nextButton = screen.getByRole("button", { name: /^next$/i });
        expect(nextButton).toBeDisabled();

        await user.type(
            screen.getByPlaceholderText(/address or wapu id/i),
            "receiver.alias"
        );

        expect(nextButton).toBeEnabled();
    });

    it("shows minimum and balance validation before quoting the ARS transfer", async () => {
        const user = userEvent.setup();

        await chooseFastSend(user);
        await user.type(
            screen.getByPlaceholderText(/name of receiver/i),
            "Ada"
        );
        await user.type(
            screen.getByPlaceholderText(/address or wapu id/i),
            "ada.cvu"
        );
        await user.click(screen.getByRole("button", { name: /^next$/i }));

        const amountInput = screen.getByPlaceholderText(/enter amount/i);
        const amountNextButton = screen.getByRole("button", {
            name: /^next$/i,
        });

        await user.type(amountInput, "499");
        expect(
            screen.getByText(/you have to send a minimum of \$500 pesos/i)
        ).toBeVisible();
        expect(amountNextButton).toBeDisabled();

        await user.clear(amountInput);
        await user.type(amountInput, "5001");
        expect(
            screen.getByText(/you don't have enough money to send this amount/i)
        ).toBeVisible();
        expect(amountNextButton).toBeDisabled();
        expect(getTransactionTentativeAmount).not.toHaveBeenCalled();
    });

    it("quotes a fast ARS transfer and sends the pending transaction payload", async () => {
        const user = userEvent.setup();

        await chooseFastSend(user);
        await user.type(
            screen.getByPlaceholderText(/name of receiver/i),
            "Ada Lovelace"
        );
        await user.type(
            screen.getByPlaceholderText(/address or wapu id/i),
            "ada.cvu"
        );
        await user.click(screen.getByRole("button", { name: /^next$/i }));
        await user.type(screen.getByPlaceholderText(/enter amount/i), "1000");
        await user.click(screen.getByRole("button", { name: /^next$/i }));

        await waitFor(() => {
            expect(getTransactionTentativeAmount).toHaveBeenCalledWith({
                alias: "ada.cvu",
                amount: 1_000,
                currency_payment: "ARS",
                currency_taken: "USDT",
                type: "fast_fiat_transfer",
            });
        });

        await user.click(screen.getByRole("button", { name: /^confirm$/i }));

        expect(sendFiat).toHaveBeenCalledWith({
            alias: "ada.cvu",
            currency_taken: "USDT",
            payment_amount: 1_000,
            receiver_name: "Ada Lovelace",
            type: "fast_fiat_transfer",
        });
        expect(routerMock.push).toHaveBeenCalledWith(
            "/newTransactionPending?id=fiat-tx-123&transaction_type=fast_fiat_transfer"
        );
    });

    it("keeps ARS and Max inside the amount field", async () => {
        const user = userEvent.setup();

        await chooseFastSend(user);
        await user.type(
            screen.getByPlaceholderText(/address or wapu id/i),
            "ada.cvu"
        );
        await user.click(screen.getByRole("button", { name: /^next$/i }));

        const amountField = screen
            .getByPlaceholderText(/enter amount/i)
            .closest("div");

        expect(amountField).toContainElement(screen.getByText(/ARS \|/));
        expect(amountField).toContainElement(
            screen.getByRole("button", { name: /^max$/i })
        );
    });

    it("fills the amount with everything the balance can cover on Max", async () => {
        // combinedBalance mirrors what the backend reports: usdt_balance * buy.
        mockSendPage({ ...defaultFixture, combinedBalance: 100_000 });
        const user = userEvent.setup();

        await chooseFastSend(user);
        await user.type(
            screen.getByPlaceholderText(/address or wapu id/i),
            "ada.cvu"
        );
        await user.click(screen.getByRole("button", { name: /^next$/i }));

        await user.click(screen.getByRole("button", { name: /^max$/i }));

        // 100 USDT at a 4% fee: funding 96.15, fee 3.85, total 100.00.
        // 96154 is the largest whole ARS amount rounding to that funding.
        const amountInput = screen.getByPlaceholderText(
            /enter amount/i
        ) as HTMLInputElement;
        expect(amountInput.value).toBe("96154");
        expect(screen.getByRole("button", { name: /^next$/i })).toBeEnabled();
    });

    it.each([
        ["fast send", 0.01, 0.005, "99014"],
        ["standard send", 0.01, 0.005, "99504"],
        ["fast send", 0, 0, "100004"],
        ["standard send", 0, 0, "100004"],
    ])(
        "uses newly resolved user fees for %s Max (%s, %s)",
        async (mode, fastFiatTransferFee, fiatTransferFee, expected) => {
            const fixture = {
                ...defaultFixture,
                combinedBalance: 100_000,
                fastFiatTransferFee: undefined,
                fiatTransferFee: undefined,
            };
            mockSendPage(fixture);
            vi.mocked(getSettings).mockResolvedValue({
                fast_fiat_transfer_fee: 0.04,
                fiat_transfer_fee: 0.02,
                min_payment_amount_ars: 500,
            });
            const user = userEvent.setup();
            const { rerender } = renderWithTamagui(<NewSendPage />);
            await waitFor(() => expect(getSettings).toHaveBeenCalledOnce());
            await user.click(
                screen.getByRole("button", { name: new RegExp(mode, "i") })
            );
            await user.type(
                screen.getByPlaceholderText(/address or wapu id/i),
                "ada.cvu"
            );
            await user.click(screen.getByRole("button", { name: /^next$/i }));
            await user.click(screen.getByRole("button", { name: /^max$/i }));
            const amountInput = screen.getByPlaceholderText(
                /enter amount/i
            ) as HTMLInputElement;
            expect(amountInput.value).toBe(
                mode === "fast send" ? "96154" : "98044"
            );

            mockSendPage({ ...fixture, fastFiatTransferFee, fiatTransferFee });
            rerender(<NewSendPage />);
            await user.click(screen.getByRole("button", { name: /^max$/i }));
            expect(amountInput.value).toBe(expected);
        }
    );

    it("uses the regular ARS transfer type for standard sends", async () => {
        const user = userEvent.setup();
        renderWithTamagui(<NewSendPage />);

        await waitFor(() => {
            expect(getSettings).toHaveBeenCalledOnce();
        });

        await user.click(
            screen.getByRole("button", { name: /standard send/i })
        );
        await user.type(
            screen.getByPlaceholderText(/address or wapu id/i),
            "standard.cvu"
        );
        await user.click(screen.getByRole("button", { name: /^next$/i }));
        await user.type(screen.getByPlaceholderText(/enter amount/i), "750");
        await user.click(screen.getByRole("button", { name: /^next$/i }));

        await waitFor(() => {
            expect(getTransactionTentativeAmount).toHaveBeenCalledWith(
                expect.objectContaining({
                    alias: "standard.cvu",
                    amount: 750,
                    type: "fiat_transfer",
                })
            );
        });
    });
});
