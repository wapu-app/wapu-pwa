import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            "react-native": "react-native-web",
        },
    },
    test: {
        environment: "jsdom",
        globals: true,
        setupFiles: ["./tests/setup.tsx"],
        include: ["tests/unit/**/*.{test,spec}.{js,jsx,ts,tsx}"],
        clearMocks: true,
        restoreMocks: true,
        coverage: {
            provider: "v8",
            reporter: ["text", "html", "json-summary"],
            reportsDirectory: "coverage",
            include: [
                "components/Tamagui*/index.{js,jsx,ts,tsx}",
                "components/NewTabLink/index.tsx",
                "components/CopyButton/index.tsx",
                "components/layout/index.jsx",
                "components/Header/index.jsx",
                "components/Referral/referral.jsx",
                "components/Swaps/*.{js,jsx}",
                "components/BuyBitcoinCard/BuyBitcoinCard.tsx",
                "hooks/useAmountNumpad.ts",
                "hooks/userAgent.ts",
                "utils/auth.jsx",
                "utils/exchangeCalculator.ts",
                "utils/transactionSign.ts",
                "utils/fonts.ts",
                "utils/validations.ts",
                "api/api.js",
                "pages/newMovements/index.jsx",
                "pages/login/index.jsx",
                "pages/newSignUp/index.jsx",
                "pages/verifyEmail/index.jsx",
                "pages/newDepositChoice/index.jsx",
                "pages/newBlockchainDeposit/index.jsx",
                "pages/newSend/index.jsx",
                "pages/newTransactionPending/index.jsx",
                "pages/newWithdrawal/index.jsx",
                "pages/swaps/index.jsx",
                "pages/apiKey/index.jsx",
            ],
        },
    },
});
