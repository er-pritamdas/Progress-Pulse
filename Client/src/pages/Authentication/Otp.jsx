import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import axios from "axios";
import { motion } from "framer-motion";
import ErrorAlert from "../../utils/Alerts/ErrorAlert";
import SuccessAlert from "../../utils/Alerts/SuccessAlert";
import { useLoading } from "../../Context/LoadingContext";
import { TitleChanger } from "../../utils/TitleChanger";
import { useAuth } from "../../Context/JwtAuthContext";
import SignupLeftCard from "../../components/Authentication/SignupLeftCaard";
import {
  ShieldCheck,
  Mail,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  Clock,
  Sparkles,
} from "lucide-react";

function Otp() {
  TitleChanger("Progress Pulse | Verify OTP");

  const { setLoading } = useLoading();
  const { setvalidToken } = useAuth();

  const [showErrorAlert, setShowErrorAlert] = useState(false);
  const [alertErrorMessage, setAlertErrorMessage] = useState("");
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);
  const [alertSuccessMessage, setAlertSuccessMessage] = useState("");
  const [disableButton, setDisableButton] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const formData = location.state?.formData || {};

  const [timer, setTimer] = useState(300);
  const [resendDisabled, setResendDisabled] = useState(true);

  const desktopInputRefs = useRef([]);
  const mobileInputRefs = useRef([]);

  useEffect(() => {
    let countdown;
    if (resendDisabled && timer > 0) {
      countdown = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else if (timer === 0) {
      setResendDisabled(false);
    }
    return () => clearInterval(countdown);
  }, [resendDisabled, timer]);

  useEffect(() => {
    return () => {
      setLoading(false);
    };
  }, []);

  // ------------------------- OTP Entry Handlers -------------------------
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);

  const focusBox = (refs, index) => {
    const el = refs.current[index];
    if (el) el.focus();
  };

  const handleChange = (index, value, refs) => {
    const cleaned = value.replace(/\D/g, "");
    if (!cleaned) {
      const newOtp = [...otp];
      newOtp[index] = "";
      setOtp(newOtp);
      return;
    }

    // Handle multi-digit input (e.g. mobile OS autofill)
    if (cleaned.length > 1) {
      const digits = cleaned.slice(0, 6).split("");
      const newOtp = ["", "", "", "", "", ""];
      digits.forEach((d, i) => {
        newOtp[i] = d;
      });
      setOtp(newOtp);
      focusBox(refs, Math.min(digits.length, 5));
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = cleaned;
    setOtp(newOtp);

    if (cleaned && index < 5) {
      focusBox(refs, index + 1);
    }
  };

  const handleKeyDown = (index, e, refs) => {
    if (e.key === "Backspace") {
      if (!otp[index] && index > 0) {
        focusBox(refs, index - 1);
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      focusBox(refs, index - 1);
    } else if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      focusBox(refs, index + 1);
    }
  };

  const handlePaste = (e, refs) => {
    e.preventDefault();
    const pasted = (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    const newOtp = ["", "", "", "", "", ""];
    pasted.split("").forEach((char, i) => {
      newOtp[i] = char;
    });
    setOtp(newOtp);
    focusBox(refs, Math.min(pasted.length, 5));
  };

  // ---------------- Login Automatically after signing up ------------------
  const LoginAfterSignup = async () => {
    try {
      const loginResponse = await axios.post("/api/v1/users/loggedin", formData, {
        withCredentials: true,
      });
      const responseData = loginResponse.data?.data;
      if (responseData?.accessToken) localStorage.setItem("token", responseData.accessToken);
      if (responseData?.refreshToken) localStorage.setItem("refreshToken", responseData.refreshToken);
      localStorage.setItem("username", formData.username);
      localStorage.setItem("remembered_username", formData.username);

      const loggedInUser = responseData?.user;
      if (loggedInUser?.email) {
        localStorage.setItem("email", loggedInUser.email);
      }
      if (loggedInUser?.fullName) {
        localStorage.setItem("fullName", loggedInUser.fullName);
      }
      if (loggedInUser?.profilePic) {
        localStorage.setItem("profilePic", loggedInUser.profilePic);
      }
      if (loggedInUser) {
        try {
          localStorage.setItem("user_profile", JSON.stringify(loggedInUser));
        } catch (e) {}
      }

      setvalidToken(true);
    } catch (error) {
      const errorMessage = error?.response?.data?.message || "Something went Wrong";
      console.log(errorMessage);
    }
  };

  // ------------------------- Submit OTP Verification -------------------------
  const handleSubmit = async (e) => {
    e.preventDefault();
    const enteredOTP = otp.join("");

    if (enteredOTP.length !== 6) {
      setAlertErrorMessage("Please enter a valid 6-digit OTP.");
      setShowErrorAlert(true);
      setTimeout(() => setShowErrorAlert(false), 4000);
      return;
    }

    try {
      setLoading(true, "Verifying and logging in...");
      setDisableButton(true);
      await axios.post("/api/v1/users/registered/verify-otp", {
        ...formData,
        otp: enteredOTP,
      });
      setAlertSuccessMessage("OTP Verified Successfully!");
      setShowSuccessAlert(true);
      LoginAfterSignup();
      setTimeout(() => {
        setLoading(false);
        setShowSuccessAlert(false);
        navigate("/dashboard");
      }, 4000);
    } catch (err) {
      setLoading(false);
      setDisableButton(false);
      const errorMessage = err.response?.data?.message || "OTP Verification Failed.";
      setAlertErrorMessage(errorMessage);
      setShowErrorAlert(true);
      setTimeout(() => setShowErrorAlert(false), 4000);
    }
  };

  // ------------------------- Resend OTP Function -------------------------
  const handleResendOtp = async () => {
    try {
      setLoading(true, "Resending verification code...");
      await axios.post("/api/v1/users/registered/resend-otp", formData);
      setAlertSuccessMessage("OTP resent successfully!");
      setShowSuccessAlert(true);
      setTimeout(() => {
        setLoading(false);
        setShowSuccessAlert(false);
      }, 4000);

      setResendDisabled(true);
      setTimer(300);
    } catch (err) {
      setLoading(false);
      const errorMessage = err.response?.data?.message || "Failed to resend OTP.";
      setAlertErrorMessage(errorMessage);
      setShowErrorAlert(true);
      setTimeout(() => setShowErrorAlert(false), 4000);
    }
  };

  const formatTime = (seconds) => {
    const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
    const secs = String(seconds % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  };

  const isOtpComplete = otp.every((d) => d !== "");

  return (
    <>
      {/* ========================================================================= */}
      {/* 1. DESKTOP VIEW (md and up)                                               */}
      {/* ========================================================================= */}
      <div className="hidden md:flex relative w-full min-h-[100dvh] bg-base-300 items-center justify-center py-8 px-4 sm:px-6 md:px-8 overflow-y-auto">
        {/* Background Animated Blobs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-24 -left-24 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-pulse-slow"></div>
          <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-secondary/20 rounded-full blur-3xl animate-pulse-slow"></div>
        </div>

        <div className="relative z-10 w-full max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-center gap-8 md:gap-12">
          {/* Left Side (Desktop Only) */}
          <motion.div
            initial={{ x: -40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.6 }}
            className="hidden md:flex w-1/2 flex-col justify-center items-center p-8 relative"
          >
            <SignupLeftCard />
          </motion.div>

          {/* Right Side - OTP Verification Card */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="w-full md:w-1/2 max-w-md"
          >
            <div className="w-full bg-base-100/80 backdrop-blur-2xl border border-base-content/10 p-6 sm:p-8 rounded-3xl shadow-2xl relative overflow-hidden">
              {showErrorAlert && <ErrorAlert message={alertErrorMessage} />}
              {showSuccessAlert && <SuccessAlert message={alertSuccessMessage} />}

              {/* Top Back Link */}
              <div className="flex items-center justify-between mb-6">
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-base-content/60 hover:text-primary transition-colors"
                >
                  <ArrowLeft size={14} />
                  <span>Back to Sign Up</span>
                </Link>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/25 text-primary text-[11px] font-bold">
                  <ShieldCheck size={12} />
                  <span>Email Verification</span>
                </span>
              </div>

              {/* Header */}
              <div className="text-center mb-6">
                <div className="w-14 h-14 rounded-2xl bg-primary/15 border border-primary/25 text-primary flex items-center justify-center mx-auto mb-3 shadow-xs">
                  <Mail size={26} />
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-base-content tracking-tight">
                  Verify Your Email
                </h1>
                <p className="text-xs sm:text-sm text-base-content/60 font-medium mt-1.5">
                  We sent a 6-digit verification code to{" "}
                  {formData.email ? (
                    <span className="font-bold text-base-content block mt-0.5 truncate">
                      {formData.email}
                    </span>
                  ) : (
                    "your registered email"
                  )}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* 6-Digit OTP Boxes */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-base-content/70 block text-center uppercase tracking-wider">
                    Enter 6-Digit Code
                  </label>
                  <div
                    className="flex items-center justify-center gap-2.5"
                    onPaste={(e) => handlePaste(e, desktopInputRefs)}
                  >
                    {otp.map((digit, index) => (
                      <input
                        key={index}
                        ref={(el) => (desktopInputRefs.current[index] = el)}
                        type="text"
                        inputMode="numeric"
                        autoComplete={index === 0 ? "one-time-code" : "off"}
                        maxLength={6}
                        value={digit}
                        onChange={(e) => handleChange(index, e.target.value, desktopInputRefs)}
                        onKeyDown={(e) => handleKeyDown(index, e, desktopInputRefs)}
                        aria-label={`OTP digit ${index + 1}`}
                        className={`w-12 h-14 text-center text-xl font-black font-mono rounded-2xl border transition-all focus:outline-none ${
                          digit
                            ? "bg-primary/10 border-primary text-primary shadow-xs"
                            : "bg-base-200/70 border-base-content/15 text-base-content focus:bg-base-100 focus:border-primary focus:ring-2 focus:ring-primary/20"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Verify Button */}
                <button
                  type="submit"
                  disabled={disableButton || !isOtpComplete}
                  className="btn btn-primary w-full h-12 rounded-2xl font-black text-sm shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all gap-2 disabled:opacity-50"
                >
                  <span>Verify &amp; Continue</span>
                  <ArrowRight size={16} />
                </button>

                {/* Resend OTP Section */}
                <div className="pt-2 border-t border-base-content/10 flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={resendDisabled}
                    className={`btn btn-ghost btn-sm rounded-xl font-bold gap-1.5 text-xs ${
                      resendDisabled
                        ? "text-base-content/50"
                        : "text-primary hover:bg-primary/10"
                    }`}
                  >
                    {resendDisabled ? (
                      <>
                        <Clock size={14} className="text-warning" />
                        <span>Resend OTP in {formatTime(timer)}</span>
                      </>
                    ) : (
                      <>
                        <RefreshCw size={14} />
                        <span>Resend Verification Code</span>
                      </>
                    )}
                  </button>
                  <p className="text-[11px] text-base-content/50 text-center">
                    Didn&apos;t receive the email? Check your spam or junk folder.
                  </p>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. PHONE VIEW (< md) - MOBILE THEME MATCHING LOGIN / SIGNUP               */}
      {/* ========================================================================= */}
      <div className="md:hidden relative w-full min-h-[100dvh] bg-base-100 flex flex-col justify-between py-4 px-4 overflow-y-auto">
        {/* Background Ambient Glow */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-72 h-72 bg-primary/15 rounded-full blur-3xl animate-pulse-slow"></div>
          <div className="absolute -bottom-20 -right-20 w-72 h-72 bg-secondary/15 rounded-full blur-3xl animate-pulse-slow"></div>
        </div>

        {/* Alerts for Mobile */}
        <div className="relative z-30">
          {showErrorAlert && <ErrorAlert message={alertErrorMessage} top={10} />}
          {showSuccessAlert && <SuccessAlert message={alertSuccessMessage} top={10} />}
        </div>

        {/* Mobile Header / Top Bar */}
        <div className="relative z-10 flex items-center justify-between pt-1 pb-3">
          <Link
            to="/signup"
            className="w-8 h-8 rounded-xl bg-base-200/80 border border-base-content/10 flex items-center justify-center text-base-content/70 hover:text-base-content active:scale-95 transition-all shadow-xs"
            aria-label="Back to signup"
          >
            <ArrowLeft size={16} />
          </Link>

          <Link to="/" className="flex items-center gap-2 font-black select-none">
            <div className="w-7 h-7 rounded-lg bg-base-200 border border-base-content/10 flex items-center justify-center overflow-hidden p-0.5 shadow-2xs">
              <img
                src="/favicon/favicon.svg"
                alt="Progress Pulse Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="tracking-tight text-base-content font-extrabold text-sm flex items-center gap-1.5">
              Progress Pulse
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            </span>
          </Link>

          <Link
            to="/login"
            className="text-xs font-bold text-primary px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/20 active:scale-95 transition-all"
          >
            Sign In
          </Link>
        </div>

        {/* Center Content Container */}
        <div className="relative z-10 w-full max-w-sm mx-auto my-auto py-2">
          {/* Eyebrow & Titles */}
          <div className="text-center mb-5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-primary text-[11px] font-bold mb-2.5 shadow-2xs">
              <Sparkles size={12} className="text-primary animate-pulse" />
              <span>Almost there</span>
            </div>
            <h1 className="text-2xl font-black text-base-content tracking-tight">
              Verify your email
            </h1>
            <p className="text-xs text-base-content/60 font-medium mt-1">
              Enter the 6-digit code sent to{" "}
              {formData.email ? (
                <span className="font-bold text-base-content block mt-0.5 truncate">
                  {formData.email}
                </span>
              ) : (
                "your email"
              )}
            </p>
          </div>

          {/* Mobile Form Card */}
          <div className="w-full bg-base-100/90 backdrop-blur-xl border border-base-content/10 p-5 rounded-2xl shadow-xl relative overflow-hidden">
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-base-content/70 uppercase tracking-wider flex items-center justify-center gap-1.5">
                  <ShieldCheck size={13} className="text-primary" />
                  <span>6-Digit Verification Code</span>
                </label>

                <div
                  className="flex items-center justify-center gap-1.5"
                  onPaste={(e) => handlePaste(e, mobileInputRefs)}
                >
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => (mobileInputRefs.current[index] = el)}
                      type="text"
                      inputMode="numeric"
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      maxLength={6}
                      value={digit}
                      onChange={(e) => handleChange(index, e.target.value, mobileInputRefs)}
                      onKeyDown={(e) => handleKeyDown(index, e, mobileInputRefs)}
                      aria-label={`OTP digit ${index + 1}`}
                      className={`w-11 h-12 text-center text-lg font-black font-mono rounded-xl border transition-all focus:outline-none ${
                        digit
                          ? "bg-primary/10 border-primary text-primary shadow-2xs"
                          : "bg-base-200/70 border-base-content/15 text-base-content focus:bg-base-100 focus:border-primary focus:ring-2 focus:ring-primary/20"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={disableButton || !isOtpComplete}
                className="btn btn-primary w-full h-11 rounded-xl font-black text-sm shadow-md shadow-primary/20 gap-2 disabled:opacity-50"
              >
                <span>Verify &amp; Continue</span>
                <ArrowRight size={15} />
              </button>

              <div className="pt-2 border-t border-base-content/10 flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resendDisabled}
                  className={`btn btn-ghost btn-xs rounded-lg font-bold gap-1.5 ${
                    resendDisabled
                      ? "text-base-content/50"
                      : "text-primary hover:bg-primary/10"
                  }`}
                >
                  {resendDisabled ? (
                    <>
                      <Clock size={12} className="text-warning" />
                      <span>Resend in {formatTime(timer)}</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw size={12} />
                      <span>Resend OTP</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Mobile Bottom Footer */}
        <div className="relative z-10 text-center pt-3 pb-1">
          <p className="text-[11px] text-base-content/50">
            Check your spam folder if you don&apos;t see the code
          </p>
        </div>
      </div>
    </>
  );
}

export default Otp;
