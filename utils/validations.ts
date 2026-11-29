export const isValidAmount = (amountValue: string) => {
    return amountValue === "" || /^\d+(\.\d{0,2})?$/.test(amountValue);
};

export const isAnAuthablePage = (pathname: string | null | undefined) => {
    if (!pathname) {
        return false;
    }

    const noAuthRequiredPaths = [
        "/signup",
        "/recoverPassword",
        "/resetPassword",
        "/verifyEmail",
        "/login",
        "/newSignUp",
        "/version",
        "/swaps",
    ];
    return !noAuthRequiredPaths.includes(pathname);
};
