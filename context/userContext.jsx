"use client";
import { useContext, createContext, useState, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { isAnAuthablePage } from "../utils/validations";
import { fetchUserData } from "../api/api";
const UserContext = createContext();

export const UserContextProvider = ({ children }) => {
    const [user, setUser] = useState({
        usdtBalance: "",
        combinedBalance: "",
        combinedBalanceCurrency: "",
        email: "",
        account: "",
        verified: "",
    });
    const [helpModalState, setHelpModalState] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [notShow, setNotShow] = useState(false);
    const pathname = usePathname();
    const router = useRouter();

    const redirectToSignup = async () => {
        router.push("/newSignUp");
    };
    const userFetch = useRef(null); // in-flight { background, promise }

    // `background` is for periodic refreshes (the home polls every minute): any
    // failure other than a session rejected by the backend keeps the last good
    // values, so a flaky network or a backend blip neither blanks the balance
    // nor sends the user to signup.
    const getUser = ({ background = false } = {}) => {
        if (!isAnAuthablePage(pathname)) {
            return Promise.resolve();
        }
        // Coalesce concurrent getUser() calls (multiple mount effects fire it in
        // the same render burst) into a single /users/home fetch.
        if (userFetch.current) {
            // A foreground caller joining a poll keeps its own failure handling.
            userFetch.current.background &&= background;
            return userFetch.current.promise;
        }
        const request = { background };
        userFetch.current = request;
        request.promise = (async () => {
            try {
                const userData = await fetchUserData();
                if (request.background && userData.refreshInconclusive) {
                    return;
                }
                if (userData.status === 401 || userData.status === 422) {
                    await redirectToSignup();
                    return;
                }
                if (request.background && userData.status !== 200) {
                    return;
                }

                let usdtArsBuy = null;
                let usdtBrlSell = null;
                let btcUsdBuy = null;
                if (userData.data.rates) {
                    userData.data.rates.forEach((rate) => {
                        if (rate.pair === "USDT/ARS") {
                            usdtArsBuy = rate.buy.toFixed(2);
                        }
                        if (rate.pair === "USDT/BRL") {
                            usdtBrlSell = rate.sell.toFixed(2);
                        }
                        if (rate.pair === "BTC/USD") {
                            btcUsdBuy = rate.buy.toFixed(3);
                        }
                    });
                }

                setUser({
                    username: userData.data.username,
                    usdtBalance: userData.data.usdt_balance || null,
                    combinedBalance: userData.data.combined_balance,
                    combinedBalanceCurrency:
                        userData.data.combined_balance_currency,
                    email: userData.data.email,
                    verified: userData.data.email_verified,
                    pixKey: userData.data.settings?.pix_key || null,
                    pixDepositFee: userData.data.settings?.pix_deposit_fee,
                    minPixDepositBrl:
                        userData.data.settings?.min_pix_deposit_brl || null,
                    minimumWithdrawalAmountUsdt:
                        userData.data.settings?.minimum_withdrawal_amount_usdt /
                            100 || null,
                    minDepositUsdt:
                        userData.data.settings?.min_deposit_usdt || null,
                    fiatTransferFee: userData.data.settings?.fiat_transfer_fee,
                    fastFiatTransferFee:
                        userData.data.settings?.fast_fiat_transfer_fee,
                    blockchains: userData.data.settings?.blockchains || null,
                    referralRewardFeePercentage: userData.data.settings
                        ? userData.data.settings.referral_reward_fee_percentage
                        : null,
                    discountReferralsPercentage: userData.data.settings
                        ? userData.data.settings.discount_referrals_percentage
                        : null,
                    referralRewardsDays: userData.data.settings
                        ? userData.data.settings.referral_rewards_days
                        : null,
                    discountReferralsDays: userData.data.settings
                        ? userData.data.settings.discount_referrals_days
                        : null,
                    rateUsdtArsBuy: usdtArsBuy,
                    rateUsdtBrlSell: usdtBrlSell,
                    rateBtcUsdBuy: btcUsdBuy,
                    rates: userData.data.rates || [],
                    isAdmin: userData.data.is_admin,
                    kycStatus: userData.data.kyc_status,
                    kycTier: userData.data.kyc_tier,
                    qrPending: userData.data.qr_pending,
                    pwaPopUp:
                        userData.data.settings?.features.pwa_pop_up || null,
                    alternativeDeposit:
                        userData.data.settings?.features.alternative_deposit ||
                        null,
                    editProfile:
                        userData.data.settings?.features.edit_profile || null,
                    fastFiatTransfer: userData.data.settings
                        ? userData.data.settings.features.fast_fiat_transfer
                        : null,
                    fiatTransfer: userData.data.settings
                        ? userData.data.settings.features.fiat_transfer
                        : null,
                    sendInnerTransf: userData.data.settings
                        ? userData.data.settings.features.send_inner_transf
                        : null,
                    deposit: userData.data.settings
                        ? userData.data.settings.features.deposit
                        : null,
                    pixDeposit: userData.data.settings
                        ? userData.data.settings.features.pix_deposit
                        : null,
                    showRecentFavContacts: userData.data.settings
                        ? userData.data.settings.features.show_recent_fav_contacts
                        : false,
                    mandatoryAliasValidation: userData.data.settings
                        ? userData.data.settings.features.mandatory_alias_validation
                        : false,
                    // A backend without the flag keeps the card, as before it existed.
                    swapsHomeCard:
                        userData.data.settings?.features?.swaps_home_card ??
                        true,
                    lightningAddress: userData.data.lightning_address || null,
                });
            } catch (error) {
                console.error("Failed to fetch user data:", error);
                if (!request.background) {
                    await redirectToSignup();
                }
            } finally {
                userFetch.current = null;
            }
        })();
        return request.promise;
    };
    return (
        <>
            <UserContext.Provider
                value={{
                    getUser,
                    user,
                    helpModalState,
                    setHelpModalState,
                    isOpen,
                    setIsOpen,
                    notShow,
                    setNotShow,
                }}
            >
                {children}
            </UserContext.Provider>
        </>
    );
};
export const useUserContext = () => useContext(UserContext);
