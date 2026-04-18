import React, { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { XIcon } from "lucide-react";
import { useClerk, useSignIn, useSignUp } from "@clerk/clerk-react";
import { useAppContext } from "../context/AppContext";

const splitName = (value) => {
  const name = value.trim();
  if (!name) {
    return { firstName: "", lastName: "" };
  }

  const [firstName, ...rest] = name.split(/\s+/);
  return {
    firstName,
    lastName: rest.join(" "),
  };
};

const getClerkErrorMessage = (error, fallbackMessage) =>
  error?.errors?.[0]?.longMessage ||
  error?.errors?.[0]?.message ||
  error?.message ||
  fallbackMessage;

const isAlreadyVerifiedError = (error) =>
  getClerkErrorMessage(error, "")
    .toLowerCase()
    .includes("already been verified");

const AuthModal = () => {
  const { authModalOpen, closeAuthModal, loginAdmin, authRefreshKey } =
    useAppContext();
  const { openSignIn, openSignUp } = useClerk();
  const {
    isLoaded: signInLoaded,
    signIn,
    setActive: setActiveSignIn,
  } = useSignIn();
  const {
    isLoaded: signUpLoaded,
    signUp,
    setActive: setActiveSignUp,
  } = useSignUp();

  const [tab, setTab] = useState("user");
  const [userMode, setUserMode] = useState("login");
  const [userForm, setUserForm] = useState({
    email: "",
    fullName: "",
    password: "",
    confirmPassword: "",
    code: "",
  });
  const [adminForm, setAdminForm] = useState({
    identifier: "",
    password: "",
  });
  const [verificationMode, setVerificationMode] = useState("");
  const [loading, setLoading] = useState(false);

  const clerkReady = signInLoaded && signUpLoaded;
  const showOtpStep = useMemo(
    () => Boolean(verificationMode),
    [verificationMode],
  );

  const resetUserForm = () =>
    setUserForm({
      email: "",
      fullName: "",
      password: "",
      confirmPassword: "",
      code: "",
    });

  const completeExistingSignUpAttempt = async () => {
    if (signUp?.status === "complete" && signUp?.createdSessionId) {
      await setActiveSignUp({ session: signUp.createdSessionId });
      toast.success("Account created successfully");
      closeAuthModal();
      return true;
    }

    return false;
  };

  useEffect(() => {
    if (!authModalOpen) {
      setTab("user");
      setUserMode("login");
      setVerificationMode("");
      setLoading(false);
      resetUserForm();
      setAdminForm({ identifier: "", password: "" });
    }
  }, [authModalOpen, authRefreshKey]);

  if (!authModalOpen) return null;

  const submitLogin = async (event) => {
    event.preventDefault();

    if (!clerkReady) {
      toast.error("Authentication is still loading");
      return;
    }

    if (!userForm.email.trim()) {
      toast.error("Enter your email first");
      return;
    }

    if (!userForm.password) {
      toast.error("Enter your password");
      return;
    }

    setLoading(true);

    try {
      const result = await signIn.create({
        identifier: userForm.email.trim(),
        password: userForm.password,
      });

      if (result.status === "complete" && result.createdSessionId) {
        await setActiveSignIn({ session: result.createdSessionId });
        toast.success("Logged in successfully");
        closeAuthModal();
        return;
      }

      toast.error("Clerk requires another login step for this account");
    } catch (error) {
      toast.error(getClerkErrorMessage(error, "Unable to log in"));
    } finally {
      setLoading(false);
    }
  };

  const submitSignUp = async (event) => {
    event.preventDefault();

    if (!clerkReady) {
      toast.error("Authentication is still loading");
      return;
    }

    if (!userForm.email.trim()) {
      toast.error("Enter your email first");
      return;
    }

    if (!userForm.password) {
      toast.error("Set a password first");
      return;
    }

    if (userForm.password !== userForm.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const { firstName, lastName } = splitName(userForm.fullName);
      const signUpPayload = {
        emailAddress: userForm.email.trim(),
        password: userForm.password,
      };

      if (firstName) {
        signUpPayload.firstName = firstName;
      }

      if (lastName) {
        signUpPayload.lastName = lastName;
      }

      await signUp.create(signUpPayload);
      await signUp.prepareEmailAddressVerification({
        strategy: "email_code",
      });
      setVerificationMode("sign-up");
      toast.success("OTP sent to your email");
    } catch (error) {
      toast.error(getClerkErrorMessage(error, "Unable to start sign up"));
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (event) => {
    event.preventDefault();

    if (!clerkReady) {
      toast.error("Authentication is still loading");
      return;
    }

    if (!userForm.code.trim()) {
      toast.error("Enter the OTP code");
      return;
    }

    setLoading(true);

    try {
      if (await completeExistingSignUpAttempt()) {
        return;
      }

      const result = await signUp.attemptEmailAddressVerification({
        code: userForm.code.trim(),
      });

      if (result.status === "complete" && result.createdSessionId) {
        await setActiveSignUp({ session: result.createdSessionId });
        toast.success("Account created successfully");
        closeAuthModal();
        return;
      }

      toast.error("Verification needs one more step in Clerk settings");
    } catch (error) {
      if (
        isAlreadyVerifiedError(error) &&
        (await completeExistingSignUpAttempt())
      ) {
        return;
      }

      if (isAlreadyVerifiedError(error)) {
        setVerificationMode("");
        setUserForm((prev) => ({ ...prev, code: "" }));
        toast.error("That OTP was already used. Request a new code.");
        return;
      }

      toast.error(getClerkErrorMessage(error, "Unable to verify OTP"));
    } finally {
      setLoading(false);
    }
  };

  const submitAdminLogin = async (event) => {
    event.preventDefault();

    setLoading(true);
    try {
      const result = await loginAdmin(adminForm.identifier, adminForm.password);
      if (result?.success) {
        toast.success("Admin session started");
        closeAuthModal();
      }
    } catch (error) {
      toast.error(error.message || "Unable to log in as admin");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#10131f] p-6 text-white shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-primary/80">
              QuickShow Access
            </p>
            <h2 className="mt-2 text-2xl font-semibold">
              {tab === "user"
                ? showOtpStep
                  ? "Verify your email"
                  : userMode === "login"
                    ? "Manual login"
                    : "Manual sign up"
                : "Admin login"}
            </h2>
            <p className="mt-2 text-sm text-gray-400">
              {tab === "user"
                ? showOtpStep
                  ? "Enter the Clerk OTP sent to your email to finish creating the account."
                  : userMode === "login"
                    ? "Use QuickShow's own login form, or switch to Clerk's screens whenever you want."
                    : "Create the account here, then Clerk sends and verifies the OTP behind the scenes."
                : "Use env-backed admin credentials, or keep using Clerk admin metadata as usual."}
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            className="rounded-full border border-white/10 p-2 text-gray-300 transition hover:border-white/20 hover:text-white"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 rounded-2xl bg-white/5 p-1 text-sm">
          <button
            type="button"
            onClick={() => {
              setTab("user");
              setVerificationMode("");
            }}
            className={`rounded-2xl px-4 py-2.5 transition ${
              tab === "user" ? "bg-primary text-white" : "text-gray-400"
            }`}
          >
            User
          </button>
          <button
            type="button"
            onClick={() => setTab("admin")}
            className={`rounded-2xl px-4 py-2.5 transition ${
              tab === "admin" ? "bg-primary text-white" : "text-gray-400"
            }`}
          >
            Admin
          </button>
        </div>

        {tab === "user" ? (
          <form
            onSubmit={
              showOtpStep
                ? verifyOtp
                : userMode === "login"
                  ? submitLogin
                  : submitSignUp
            }
            className="mt-6 space-y-4"
          >
            {!showOtpStep && (
              <div className="grid grid-cols-2 rounded-2xl bg-white/5 p-1 text-sm">
                <button
                  type="button"
                  onClick={() => setUserMode("login")}
                  className={`rounded-2xl px-4 py-2.5 transition ${
                    userMode === "login"
                      ? "bg-primary text-white"
                      : "text-gray-400"
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => setUserMode("signup")}
                  className={`rounded-2xl px-4 py-2.5 transition ${
                    userMode === "signup"
                      ? "bg-primary text-white"
                      : "text-gray-400"
                  }`}
                >
                  Sign up
                </button>
              </div>
            )}

            <input
              type="email"
              placeholder="Email address"
              value={userForm.email}
              onChange={(event) =>
                setUserForm((prev) => ({ ...prev, email: event.target.value }))
              }
              disabled={showOtpStep}
              className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 outline-none transition focus:border-primary"
            />

            {!showOtpStep && userMode === "login" && (
              <input
                type="password"
                placeholder="Password"
                value={userForm.password}
                onChange={(event) =>
                  setUserForm((prev) => ({
                    ...prev,
                    password: event.target.value,
                  }))
                }
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 outline-none transition focus:border-primary"
              />
            )}

            {!showOtpStep && userMode === "signup" && (
              <>
                <input
                  type="text"
                  placeholder="Full name"
                  value={userForm.fullName}
                  onChange={(event) =>
                    setUserForm((prev) => ({
                      ...prev,
                      fullName: event.target.value,
                    }))
                  }
                  className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 outline-none transition focus:border-primary"
                />
                <input
                  type="password"
                  placeholder="Password"
                  value={userForm.password}
                  onChange={(event) =>
                    setUserForm((prev) => ({
                      ...prev,
                      password: event.target.value,
                    }))
                  }
                  className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 outline-none transition focus:border-primary"
                />
                <input
                  type="password"
                  placeholder="Re-enter password"
                  value={userForm.confirmPassword}
                  onChange={(event) =>
                    setUserForm((prev) => ({
                      ...prev,
                      confirmPassword: event.target.value,
                    }))
                  }
                  className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 outline-none transition focus:border-primary"
                />
              </>
            )}

            {showOtpStep && (
              <input
                type="text"
                placeholder="Enter OTP"
                value={userForm.code}
                onChange={(event) =>
                  setUserForm((prev) => ({ ...prev, code: event.target.value }))
                }
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 outline-none transition focus:border-primary"
              />
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-primary px-4 py-3 font-medium transition hover:bg-primary-dull disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading
                ? "Please wait..."
                : showOtpStep
                  ? "Verify and continue"
                  : userMode === "login"
                    ? "Log in"
                    : "Create account"}
            </button>

            {showOtpStep && (
              <button
                type="button"
                onClick={() => {
                  setVerificationMode("");
                  setUserForm((prev) => ({ ...prev, code: "" }));
                }}
                className="w-full rounded-2xl border border-white/10 px-4 py-3 text-sm text-gray-300 transition hover:border-white/20 hover:text-white"
              >
                Back to sign up
              </button>
            )}

            <button
              type="button"
              onClick={userMode === "signup" ? openSignUp : openSignIn}
              className="w-full rounded-2xl border border-white/10 px-4 py-3 text-sm text-gray-300 transition hover:border-white/20 hover:text-white"
            >
              Use Clerk {userMode === "signup" ? "sign-up" : "sign-in"} instead
            </button>
          </form>
        ) : (
          <form onSubmit={submitAdminLogin} className="mt-6 space-y-4">
            <input
              type="text"
              placeholder="Admin email or username"
              value={adminForm.identifier}
              onChange={(event) =>
                setAdminForm((prev) => ({
                  ...prev,
                  identifier: event.target.value,
                }))
              }
              className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 outline-none transition focus:border-primary"
            />
            <input
              type="password"
              placeholder="Admin password"
              value={adminForm.password}
              onChange={(event) =>
                setAdminForm((prev) => ({
                  ...prev,
                  password: event.target.value,
                }))
              }
              className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 outline-none transition focus:border-primary"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-primary px-4 py-3 font-medium transition hover:bg-primary-dull disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? "Checking..." : "Start admin session"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default AuthModal;
