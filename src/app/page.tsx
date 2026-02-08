"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Inter } from "next/font/google";
import { motion } from "framer-motion";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import Image from "next/image";
import FloatingMockup from "@/components/FloatingMockup";

// Load Inter font
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

// OKLCH Colors
const colors = {
  white: "oklch(100% 0 0)",
  gray50: "oklch(98.5% 0.002 260)",
  gray100: "oklch(96% 0.004 260)",
  gray200: "oklch(92% 0.006 260)",
  gray300: "oklch(87% 0.008 260)",
  gray400: "oklch(70% 0.01 260)",
  gray500: "oklch(55% 0.012 260)",
  gray600: "oklch(45% 0.012 260)",
  gray700: "oklch(35% 0.01 260)",
  gray900: "oklch(15% 0.006 260)",
  primary500: "oklch(55% 0.18 250)",
  primary600: "oklch(48% 0.18 250)",
};

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [animKey, setAnimKey] = useState(0);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        setAnimKey((k) => k + 1);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // Dummy auth with small delay
    setTimeout(() => {
      router.push("/dashboard");
    }, 1200);
  };

  return (
    <div key={animKey} className={`min-h-screen w-full flex ${inter.className} overflow-hidden`} style={{ background: colors.white }}>
      {/* LEFT SIDE - FORM */}
      <div className="w-full lg:w-[45%] flex flex-col justify-center px-8 lg:px-24 xl:px-32 relative z-10">

        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="absolute top-10 lg:top-12 left-8 lg:left-24 xl:left-32 flex items-center gap-2.5"
        >
          <div
            className="w-7 h-7 rotate-45 flex items-center justify-center rounded-[3px]"
            style={{
              background: `linear-gradient(135deg, ${colors.primary500}, ${colors.primary600})`,
              boxShadow: `0 2px 8px oklch(55% 0.18 250 / 0.3)`
            }}
          />
          <span className="text-xl font-bold tracking-tight" style={{ color: colors.gray900 }}>NeuroTrade</span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20, filter: "blur(12px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="w-full max-w-[400px] mx-auto lg:mx-0"
        >
          <h1
            className="text-[32px] font-semibold mb-2 tracking-tight"
            style={{ color: colors.gray900 }}
          >
            Welcome back
          </h1>
          <p className="text-[15px] mb-8" style={{ color: colors.gray500 }}>
            Sign in to your account to continue
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Company Dropdown (Disabled) */}
            <div className="space-y-2">
              <label
                className="text-[13px] font-medium"
                style={{ color: colors.gray600 }}
                htmlFor="company"
              >
                Company
              </label>
              <div className="relative">
                <div
                  className="w-full h-[52px] px-4 rounded-xl flex items-center justify-between cursor-not-allowed transition-all duration-200"
                  style={{
                    background: colors.gray100,
                    border: `1px solid ${colors.gray200}`,
                    color: colors.gray500
                  }}
                >
                  <div className="flex items-center gap-3">
                    <Image
                      src="/nbc.jpg"
                      alt="National Bank"
                      width={28}
                      height={28}
                      className="rounded-lg"
                      style={{ boxShadow: '0 1px 3px oklch(0% 0 0 / 0.1)' }}
                    />
                    <span className="text-[15px] font-medium" style={{ color: colors.gray600 }}>National Bank</span>
                  </div>
                  <ChevronDown className="w-4 h-4" style={{ color: colors.gray400 }} />
                </div>
              </div>
            </div>

            {/* Email Input */}
            <div className="space-y-2">
              <label
                className="text-[13px] font-medium"
                style={{ color: colors.gray600 }}
                htmlFor="email"
              >
                Email address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-[52px] px-4 rounded-xl text-[15px] transition-all duration-200 ease-out"
                style={{
                  background: colors.gray50,
                  border: `1px solid ${colors.gray200}`,
                  color: colors.gray900,
                  outline: 'none'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = colors.primary500;
                  e.target.style.boxShadow = '0 0 0 3px oklch(55% 0.18 250 / 0.12)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = colors.gray200;
                  e.target.style.boxShadow = 'none';
                }}
                placeholder="name@nbc.ca"
              />
            </div>

            {/* Password Input */}
            <div className="space-y-2">
              <label
                className="text-[13px] font-medium"
                style={{ color: colors.gray600 }}
                htmlFor="password"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-[52px] px-4 rounded-xl text-[15px] transition-all duration-200 ease-out"
                style={{
                  background: colors.gray50,
                  border: `1px solid ${colors.gray200}`,
                  color: colors.gray900,
                  outline: 'none'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = colors.primary500;
                  e.target.style.boxShadow = '0 0 0 3px oklch(55% 0.18 250 / 0.12)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = colors.gray200;
                  e.target.style.boxShadow = 'none';
                }}
                placeholder="••••••••"
              />
            </div>

            {/* Main Button */}
            <motion.button
              whileHover={{ scale: isLoading ? 1 : 1.015, y: isLoading ? 0 : -1 }}
              whileTap={{ scale: isLoading ? 1 : 0.985 }}
              className="w-full h-[52px] font-semibold rounded-xl text-[15px] mt-3 flex items-center justify-center gap-2.5 transition-all duration-200"
              style={{
                background: `linear-gradient(135deg, ${colors.primary500}, ${colors.primary600})`,
                color: colors.white,
                boxShadow: '0 2px 12px oklch(55% 0.18 250 / 0.35), 0 1px 3px oklch(0% 0 0 / 0.1)',
                opacity: isLoading ? 0.85 : 1,
                cursor: isLoading ? 'not-allowed' : 'pointer'
              }}
              type="submit"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Signing in...
                </>
              ) : (
                "Sign in"
              )}
            </motion.button>

            {/* Divider */}
            <div className="flex items-center gap-4 my-7">
              <div className="flex-1 h-px" style={{ background: colors.gray200 }}></div>
              <span className="text-[13px] font-medium" style={{ color: colors.gray400 }}>or</span>
              <div className="flex-1 h-px" style={{ background: colors.gray200 }}></div>
            </div>

            {/* SSO Button */}
            <motion.button
              whileHover={{ scale: 1.01, y: -1 }}
              whileTap={{ scale: 0.99 }}
              type="button"
              className="w-full h-[52px] flex items-center justify-center gap-2 rounded-xl font-medium text-[15px] transition-all duration-200"
              style={{
                background: colors.white,
                border: `1px solid ${colors.gray200}`,
                color: colors.gray700,
                boxShadow: '0 1px 2px oklch(0% 0 0 / 0.04)'
              }}
            >
              Continue with SSO
              <ArrowUpRight className="w-4 h-4" style={{ color: colors.gray400 }} />
            </motion.button>

            {/* Footer Links */}
            <div className="flex flex-col items-center gap-3 mt-10 text-[14px]" style={{ color: colors.gray500 }}>
              <p>
                Don&apos;t have an account?{" "}
                <a
                  href="#"
                  className="font-medium transition-colors duration-200"
                  style={{ color: colors.primary500 }}
                  onMouseEnter={(e) => e.currentTarget.style.color = colors.primary600}
                  onMouseLeave={(e) => e.currentTarget.style.color = colors.primary500}
                >
                  Sign up here
                </a>
              </p>
              <p>
                Trouble signing in?{" "}
                <a
                  href="#"
                  className="font-medium transition-colors duration-200"
                  style={{ color: colors.primary500 }}
                  onMouseEnter={(e) => e.currentTarget.style.color = colors.primary600}
                  onMouseLeave={(e) => e.currentTarget.style.color = colors.primary500}
                >
                  Reset password
                </a>
              </p>
            </div>
          </form>
        </motion.div>
      </div>

      {/* RIGHT SIDE - ARTWORK */}
      <FloatingMockup />
    </div>
  );
}
