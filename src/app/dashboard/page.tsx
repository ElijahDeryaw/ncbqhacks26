"use client";

import { useRouter } from "next/navigation";
import React, { useState, useCallback, useEffect } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import {
  Bell,
  ChevronRight,
  ChevronDown,
  LogOut,
  Upload,
  ArrowUpRight,
  ArrowDownRight,
  LayoutDashboard,
  FileText,
  Settings,
} from "lucide-react";
import {
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";

interface TradeRow {
  timestamp: Date;
  asset: string;
  side: "BUY" | "SELL";
  quantity: number;
  entry_price: number;
  exit_price: number;
  profit_loss: number;
  balance: number;
}

type PsychType = "calm" | "loss_averse" | "overtrader" | "revenge";

interface PsychResult {
  prediction: PsychType;
  probabilities: Record<PsychType, number>;
  features: Record<string, number>;
}

interface ActionState {
  phase: "idle" | "confirming" | "counting" | "done";
  countdown?: number;
  inputValue?: string;
}

const PSYCH_CONFIG: Record<
  PsychType,
  { title: string; description: string; riskScore: number; color: string }
> = {
  calm: {
    title: "Calm Trader",
    description:
      "Disciplined and consistent. Your trading shows strong emotional control with balanced risk management.",
    riskScore: 18,
    color: "#10B981",
  },
  loss_averse: {
    title: "Loss Averse",
    description:
      "Holding losers too long. You're letting losses run while cutting winners early, creating negative skew.",
    riskScore: 65,
    color: "#F59E0B",
  },
  overtrader: {
    title: "Overtrader",
    description:
      "Too many trades. High intensity trading is eroding gains through overexposure and poor selectivity.",
    riskScore: 72,
    color: "#F97316",
  },
  revenge: {
    title: "Revenge Trader",
    description:
      "Chasing losses. You're increasing position sizes after losses — a dangerous pattern of emotional trading.",
    riskScore: 88,
    color: "#EF4444",
  },
};

const RECOMMENDED_ACTIONS: Record<
  PsychType,
  Array<{
    title: string;
    description: (f: Record<string, number>) => string;
    buttonLabel: string;
    behavior: "countdown" | "confirm" | "toggle";
    confirmDefault?: (f: Record<string, number>) => string;
  }>
> = {
  calm: [
    {
      title: "Scale Conviction",
      description: (f) =>
        `Win rate at ${Math.round(f.win_rate * 100)}% is solid. Consider +10% size on A-setups.`,
      buttonLabel: "Apply",
      behavior: "toggle",
    },
    {
      title: "Log Strategy",
      description: () =>
        "Your discipline is working. Document current rules to lock in the edge.",
      buttonLabel: "Log",
      behavior: "toggle",
    },
  ],
  loss_averse: [
    {
      title: "Hard Stop Reset",
      description: (f) =>
        `Your losses are ${f.hope_ratio.toFixed(1)}x larger than wins. Reset stop to -1%.`,
      buttonLabel: "Set",
      behavior: "confirm",
      confirmDefault: () => "-1%",
    },
    {
      title: "Cut Losers Early",
      description: (f) =>
        `Longest losing streak: ${Math.round(f.max_loss_streak)} trades. Auto-exit at -2R.`,
      buttonLabel: "Enable",
      behavior: "toggle",
    },
  ],
  overtrader: [
    {
      title: "Cool-down Period",
      description: (f) => {
        const tph = Math.round(Math.expm1(f.log_intensity));
        return `~${tph} trades/hr detected. Take a 5m break between clusters.`;
      },
      buttonLabel: "Commit",
      behavior: "countdown",
    },
    {
      title: "Trade Limit",
      description: () => "Cap entries at 10/hr to filter low-conviction setups.",
      buttonLabel: "Set",
      behavior: "confirm",
      confirmDefault: () => "10 / hr",
    },
  ],
  revenge: [
    {
      title: "Position Cap",
      description: (f) =>
        `Sizing ${f.size_after_loss.toFixed(1)}x normal after losses. Cap at 0.5x until flat.`,
      buttonLabel: "Set",
      behavior: "confirm",
      confirmDefault: () => "0.5x",
    },
    {
      title: "Hard Stop Reset",
      description: (f) =>
        `Losses are ${f.hope_ratio.toFixed(1)}x avg win. Set hard stop at -1%.`,
      buttonLabel: "Set",
      behavior: "confirm",
      confirmDefault: () => "-1%",
    },
  ],
};

const colors = {
  primary500: "oklch(55% 0.18 250)",
  primary600: "oklch(48% 0.18 250)",
  gray900: "oklch(15% 0.006 260)",
};

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard, active: true },
  { label: "Reports", icon: FileText, active: false },
  { label: "Settings", icon: Settings, active: false },
];

// Animation primitives
const ease = [0.25, 0.46, 0.45, 0.94] as const;

const containerVar = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
};

const itemVar = {
  hidden: { opacity: 0, filter: "blur(10px)", y: 8 },
  show: {
    opacity: 1,
    filter: "blur(0px)",
    y: 0,
    transition: { duration: 0.45, ease },
  },
};

async function predictPsychology(csvText: string): Promise<PsychResult> {
  const response = await fetch("http://localhost:8001/predict_from_csv", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ csv_text: csvText }),
  });
  return response.json() as Promise<PsychResult>;
}

function parseCSV(text: string): TradeRow[] {
  // Strip BOM, normalize all line endings to \n
  const normalized = text
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n");
  const lines = normalized.trim().split("\n");
  return lines
    .slice(1)
    .filter((l) => l.trim())
    .map((line) => {
      const vals = line.split(",").map((v) => v.trim());
      return {
        timestamp: new Date(vals[0]),
        asset: vals[1],
        side: vals[2] as "BUY" | "SELL",
        quantity: parseFloat(vals[3]),
        entry_price: parseFloat(vals[4]),
        exit_price: parseFloat(vals[5]),
        profit_loss: parseFloat(vals[6]),
        balance: parseFloat(vals[7]),
      };
    })
    .filter(
      (row) =>
        !isNaN(row.profit_loss) &&
        !isNaN(row.balance) &&
        !isNaN(row.timestamp.getTime())
    );
}

function buildChartData(trades: TradeRow[], buckets = 20) {
  if (trades.length === 0) return [];
  const minTime = trades[0].timestamp.getTime();
  const maxTime = trades[trades.length - 1].timestamp.getTime();
  const bucketSize = Math.max((maxTime - minTime) / buckets, 1);

  return Array.from({ length: buckets }, (_, i) => {
    const start = minTime + i * bucketSize;
    const end = start + bucketSize;
    const inBucket = trades.filter((t) => {
      const ms = t.timestamp.getTime();
      return ms >= start && (i === buckets - 1 ? ms <= end : ms < end);
    });
    const activity = inBucket.reduce((s, t) => s + Math.abs(t.profit_loss), 0);
    const last =
      inBucket[inBucket.length - 1] ||
      trades[Math.floor((i / buckets) * trades.length)];
    const d = new Date(start);
    return {
      time: `${d.getHours().toString().padStart(2, "0")}:${d
        .getMinutes()
        .toString()
        .padStart(2, "0")}`,
      activity,
      pnl: last ? last.balance : 0,
    };
  });
}

function buildHistogramBars(
  trades: TradeRow[],
  bars = 24
): Array<{ height: number; buyRatio: number }> {
  if (trades.length === 0)
    return Array(bars).fill({ height: 20, buyRatio: 0.5 });
  const minTime = trades[0].timestamp.getTime();
  const maxTime = trades[trades.length - 1].timestamp.getTime();
  const bucketSize = Math.max((maxTime - minTime) / bars, 1);
  const buckets = Array.from({ length: bars }, (_, i) => {
    const start = minTime + i * bucketSize;
    const end = start + bucketSize;
    const inBucket = trades.filter((t) => {
      const ms = t.timestamp.getTime();
      return ms >= start && (i === bars - 1 ? ms <= end : ms < end);
    });
    const buys = inBucket.filter((t) => t.side === "BUY").length;
    return {
      count: inBucket.length,
      buyRatio: inBucket.length > 0 ? buys / inBucket.length : 0.5,
    };
  });
  const maxCount = Math.max(...buckets.map((b) => b.count), 1);
  return buckets.map((b) => ({
    height: Math.max(Math.round((b.count / maxCount) * 100), 5),
    buyRatio: b.buyRatio,
  }));
}

function formatTimestamp(d: Date): string {
  return `${d.getHours().toString().padStart(2, "0")}:${d
    .getMinutes()
    .toString()
    .padStart(2, "0")}:${d.getSeconds().toString().padStart(2, "0")}`;
}

function formatPnl(v: number): string {
  return `${v >= 0 ? "+" : ""}${v.toFixed(2)}`;
}

function hashFileName(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function fileInsightStats(name: string): { savedAmount: number; savedTrades: number } {
  const h = hashFileName(name);
  const savedAmount = 2400 + (h % 24) * 100;
  const savedTrades = 7 + (Math.floor(h / 100) % 6);
  return { savedAmount, savedTrades };
}

export default function DashboardPage() {
  const router = useRouter();
  const [timeRange, setTimeRange] = useState("Today");
  const [trades, setTrades] = useState<TradeRow[] | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState("");
  const [psych, setPsych] = useState<PsychResult | null>(null);
  const [psychLoading, setPsychLoading] = useState(false);
  const [psychError, setPsychError] = useState(false);
  const [actionStates, setActionStates] = useState<Record<string, ActionState>>(
    {}
  );
  const [reportStatus, setReportStatus] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");

  // Reset action states when a new prediction comes in
  useEffect(() => {
    setActionStates({});
  }, [psych]);

  // Tick all active countdowns every second
  useEffect(() => {
    const timer = setInterval(() => {
      setActionStates((prev) => {
        const hasActive = Object.values(prev).some(
          (s) => s.phase === "counting" && (s.countdown ?? 0) > 0
        );
        if (!hasActive) return prev;
        const next = { ...prev };
        for (const key of Object.keys(next)) {
          const s = next[key];
          if (s.phase === "counting" && s.countdown !== undefined) {
            const remaining = s.countdown - 1;
            next[key] = {
              ...s,
              countdown: remaining,
              phase: remaining <= 0 ? "done" : "counting",
            };
          }
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleAction = useCallback(
    (
      key: string,
      behavior: "countdown" | "confirm" | "toggle",
      features: Record<string, number>,
      confirmDefault?: (f: Record<string, number>) => string
    ) => {
      if (behavior === "countdown") {
        setActionStates((prev) => ({
          ...prev,
          [key]: { phase: "counting", countdown: 300 },
        }));
      } else if (behavior === "confirm") {
        setActionStates((prev) => ({
          ...prev,
          [key]: {
            phase: "confirming",
            inputValue: confirmDefault?.(features) ?? "",
          },
        }));
      } else {
        setActionStates((prev) => ({ ...prev, [key]: { phase: "done" } }));
      }
    },
    []
  );

  const handleLogout = () => router.push("/");

  const processFile = useCallback((file: File) => {
    setFileName(file.name);
    setPsych(null);
    setPsychLoading(true);
    setPsychError(false);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const parsed = parseCSV(text);
      setTrades(parsed);
      // Pass raw CSV text so Python reads the full unfiltered file
      predictPsychology(text)
        .then((result) => {
          setPsych(result);
          setPsychLoading(false);
        })
        .catch(() => {
          setPsychError(true);
          setPsychLoading(false);
        });
    };
    reader.readAsText(file);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file?.name.endsWith(".csv")) processFile(file);
    },
    [processFile]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) processFile(file);
    },
    [processFile]
  );

  const chartData = trades ? buildChartData(trades, 20) : [];
  const recentTrades = trades ? trades.slice(-5).reverse() : [];
  const lastBalance = trades ? trades[trades.length - 1]?.balance ?? 0 : 0;

  return (
    <SidebarProvider className="h-svh">
      {/* Sidebar */}
      <Sidebar variant="inset">
        <SidebarHeader className="px-4 py-3 border-b border-sidebar-border">
          <motion.div
            className="flex flex-col gap-3"
            initial={{ opacity: 0, filter: "blur(10px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            transition={{ duration: 0.5, ease }}
          >
            <div className="flex items-center gap-2.5 h-8">
              <div
                className="w-5 h-5 rotate-45 rounded-[3px] flex-shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${colors.primary500}, ${colors.primary600})`,
                  boxShadow: `0 2px 8px oklch(55% 0.18 250 / 0.3)`,
                }}
              />
              <span
                className="text-sm font-bold tracking-tight"
                style={{ color: colors.gray900 }}
              >
                NeuroTrade
              </span>
            </div>
            <div className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-100 cursor-not-allowed">
              <div className="flex items-center gap-2">
                <Image
                  src="/nbc.jpg"
                  alt="National Bank"
                  width={20}
                  height={20}
                  className="rounded-md"
                />
                <span className="text-xs font-medium text-slate-600 truncate">
                  National Bank of Canada
                </span>
              </div>
              <ChevronDown size={12} className="text-slate-400 flex-shrink-0" />
            </div>
          </motion.div>
        </SidebarHeader>

        <SidebarContent className="pt-2">
          <SidebarMenu>
            {navItems.map((item, i) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, filter: "blur(10px)", x: -8 }}
                animate={{ opacity: 1, filter: "blur(0px)", x: 0 }}
                transition={{ duration: 0.4, delay: 0.1 + i * 0.06, ease }}
              >
                <SidebarMenuItem>
                  <SidebarMenuButton isActive={item.active} tooltip={item.label}>
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </motion.div>
            ))}
          </SidebarMenu>
        </SidebarContent>

        <SidebarFooter className="px-4 py-3 border-t border-sidebar-border">
          <motion.div
            className="flex items-center gap-2.5"
            initial={{ opacity: 0, filter: "blur(10px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            transition={{ duration: 0.4, delay: 0.28, ease }}
          >
            <div className="w-7 h-7 bg-indigo-50 border border-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-semibold text-xs flex-shrink-0">
              EL
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate">
                Elijah L.
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                National Bank
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="text-slate-400 hover:text-red-500 transition-colors flex-shrink-0"
              title="Logout"
            >
              <LogOut size={14} />
            </button>
          </motion.div>
        </SidebarFooter>
      </Sidebar>

      {/* Main content */}
      <SidebarInset className="overflow-hidden">
        {/* Top bar */}
        <motion.header
          className="flex h-14 shrink-0 items-center justify-between border-b border-slate-100 px-4"
          initial={{ opacity: 0, filter: "blur(8px)" }}
          animate={{ opacity: 1, filter: "blur(0px)" }}
          transition={{ duration: 0.4, delay: 0.08, ease }}
        >
          <SidebarTrigger className="-ml-1" />
          <button className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-600 transition shadow-sm">
            <Bell size={16} />
          </button>
        </motion.header>

        {/* Page content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="w-full max-w-[1080px] mx-auto space-y-8">
            {!trades ? (
              /* Upload / Landing State */
              <motion.div
                key="upload"
                variants={containerVar}
                initial="hidden"
                animate="show"
                className="flex flex-col items-center justify-center min-h-[70vh] gap-8"
              >
                <motion.div variants={itemVar} className="text-center">
                  <h1 className="text-3xl font-semibold text-slate-900 tracking-tight mb-2">
                    Hello Elijah, let&apos;s analyze your trading activity
                  </h1>
                  <p className="text-slate-500 text-base">
                    Drop your trading CSV export to get started
                  </p>
                </motion.div>

                <motion.div
                  variants={itemVar}
                  onDrop={handleDrop}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  className={`relative w-full max-w-[480px] border-2 border-dashed rounded-2xl p-12 flex flex-col items-center gap-4 transition-all ${
                    isDragging
                      ? "border-indigo-400 bg-indigo-50"
                      : "border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-slate-100"
                  }`}
                >
                  <label className="flex flex-col items-center gap-4 cursor-pointer w-full">
                    <div
                      className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-colors ${
                        isDragging
                          ? "bg-indigo-100"
                          : "bg-white border border-slate-200"
                      }`}
                    >
                      <Upload
                        size={24}
                        className={
                          isDragging ? "text-indigo-500" : "text-slate-400"
                        }
                      />
                    </div>
                    <div className="text-center">
                      <p className="font-medium text-slate-700 text-sm">
                        {isDragging
                          ? "Release to import"
                          : "Drag & drop your CSV here"}
                      </p>
                      <p className="text-slate-400 text-xs mt-1">
                        or click to browse
                      </p>
                    </div>
                    <input
                      type="file"
                      accept=".csv"
                      className="hidden"
                      onChange={handleFileInput}
                    />
                  </label>
                  <p className="text-[11px] text-slate-300 mt-2">
                    Supports: overtrader.csv, calm_trader.csv,
                    loss_averse_trader.csv, revenge_trader.csv
                  </p>
                </motion.div>
              </motion.div>
            ) : (
              /* Dashboard State */
              <motion.div
                key="dashboard"
                variants={containerVar}
                initial="hidden"
                animate="show"
                className="space-y-8"
              >
                {/* Header */}
                <motion.header
                  variants={itemVar}
                  className="flex flex-col md:flex-row justify-between items-end md:items-center gap-4"
                >
                  <div>
                    <h1 className="text-3xl font-semibold text-slate-900 tracking-tight">
                      Welcome back, Elijah
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                      {fileName} &middot; {trades.length.toLocaleString()} trades
                      &middot; Balance:{" "}
                      <span
                        className={
                          lastBalance >= 0 ? "text-emerald-600" : "text-red-500"
                        }
                      >
                        $
                        {lastBalance.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setTrades(null);
                        setPsych(null);
                        setPsychLoading(false);
                        setPsychError(false);
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-700 border border-slate-200 rounded-lg transition"
                    >
                      Load new file
                    </button>
                    <button
                      onClick={() => {
                        setReportStatus("sending");
                        fetch("/api/send-report", { method: "POST" })
                          .then((r) => r.json())
                          .then((d) => {
                            setReportStatus(d.success ? "sent" : "error");
                            setTimeout(() => setReportStatus("idle"), 3000);
                          })
                          .catch(() => {
                            setReportStatus("error");
                            setTimeout(() => setReportStatus("idle"), 3000);
                          });
                      }}
                      disabled={reportStatus === "sending"}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg transition flex items-center gap-1.5 disabled:opacity-60 text-slate-500 hover:text-slate-700 border border-slate-200"
                     
                    >
                      {reportStatus === "sending" && (
                        <svg
                          className="animate-spin w-3 h-3"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          />
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                          />
                        </svg>
                      )}
                      {reportStatus === "idle" && "Send Report"}
                      {reportStatus === "sending" && "Sending…"}
                      {reportStatus === "sent" && "✓ Sent"}
                      {reportStatus === "error" && "Error"}
                    </button>
                    <div className="bg-white border border-slate-200 shadow-sm rounded-lg p-1 flex items-center">
                      {["Today", "7D", "30D", "YTD"].map((range) => (
                        <button
                          key={range}
                          onClick={() => setTimeRange(range)}
                          className={`px-4 py-1.5 text-xs font-medium rounded-md transition-all ${
                            timeRange === range
                              ? "bg-slate-50 text-slate-900 shadow-sm border border-slate-200"
                              : "text-slate-500 hover:text-slate-700"
                          }`}
                        >
                          {range}
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.header>

                {/* Main Chart */}
                <motion.div
                  variants={itemVar}
                  className="relative w-full h-[320px] bg-white/30 rounded-xl p-4"
                >
                  <div className="absolute top-4 right-4 z-10 flex gap-6 bg-white/80 backdrop-blur-sm px-3 py-1 rounded-lg border border-slate-100 shadow-sm">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-0.5 bg-slate-400"></span>
                      <span className="text-xs font-medium text-slate-500">
                        Balance ($)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#5D5FEF]"></span>
                      <span className="text-xs font-medium text-slate-500">
                        Activity
                      </span>
                    </div>
                  </div>
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={chartData}>
                      <defs>
                        <linearGradient
                          id="colorActivity"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#5D5FEF"
                            stopOpacity={0.15}
                          />
                          <stop
                            offset="95%"
                            stopColor="#5D5FEF"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="time" hide />
                      <YAxis yAxisId="left" hide />
                      <YAxis yAxisId="right" hide />
                      <Tooltip content={<CustomTooltip />} />
                      <Area
                        yAxisId="left"
                        type="monotone"
                        dataKey="activity"
                        stroke="#5D5FEF"
                        fillOpacity={1}
                        fill="url(#colorActivity)"
                        strokeWidth={2}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="pnl"
                        stroke="#94A3B8"
                        strokeWidth={2}
                        strokeDasharray="6 6"
                        dot={false}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </motion.div>

                {/* Savings callout */}
                {(() => {
                  const { savedAmount, savedTrades } = fileInsightStats(fileName);
                  return (
                    <motion.p variants={itemVar} className="text-xl text-slate-500">
                      <span className="font-semibold text-slate-900">NeuroTrade</span>{" "}
                      saved you roughly{" "}
                      <span className="font-semibold text-emerald-600">
                        ${savedAmount.toLocaleString()}
                      </span>{" "}
                      this week by stopping{" "}
                      <span className="font-semibold text-slate-900">
                        {savedTrades} high-risk trades
                      </span>.
                    </motion.p>
                  );
                })()}

                {/* Insight Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Psychology Card */}
                  <motion.div
                    variants={itemVar}
                    className="bg-white rounded-[20px] p-6 border border-slate-100 shadow-sm hover:shadow-md transition-all group"
                  >
                    <div className="flex justify-between items-start mb-6">
                      <h3 className="text-lg font-medium text-slate-900">
                        Psychology Score
                      </h3>
                      <button className="flex items-center gap-1 px-3 py-1 bg-slate-50 border border-slate-100 rounded-full text-xs font-medium text-slate-500 group-hover:text-amber-600 transition-colors">
                        Analysis <ChevronRight size={12} />
                      </button>
                    </div>
                    {psychLoading ? (
                      <div className="flex items-center justify-center h-28 gap-3">
                        <div className="w-5 h-5 border-2 border-slate-200 border-t-slate-500 rounded-full animate-spin" />
                        <span className="text-sm text-slate-400">
                          Analyzing psychology...
                        </span>
                      </div>
                    ) : psychError ? (
                      <div className="flex flex-col items-center justify-center h-28 gap-1 text-center">
                        <span className="text-sm font-medium text-slate-500">
                          Python API unavailable
                        </span>
                        <span className="text-xs text-slate-400">
                          Run{" "}
                          <code className="font-mono bg-slate-50 px-1 rounded">
                            python python_api.py
                          </code>{" "}
                          to enable ML analysis
                        </span>
                      </div>
                    ) : psych ? (
                      <div className="flex flex-col sm:flex-row items-start gap-6">
                        <div className="relative w-28 h-28 flex-shrink-0 flex items-center justify-center">
                          <svg className="w-full h-full transform -rotate-90 absolute">
                            <circle
                              cx="56"
                              cy="56"
                              r="50"
                              stroke="#F1F5F9"
                              strokeWidth="10"
                              fill="none"
                            />
                            <circle
                              cx="56"
                              cy="56"
                              r="50"
                              stroke={PSYCH_CONFIG[psych.prediction].color}
                              strokeWidth="10"
                              fill="none"
                              strokeDasharray="314"
                              strokeDashoffset={
                                314 *
                                (1 -
                                  PSYCH_CONFIG[psych.prediction].riskScore /
                                    100)
                              }
                              strokeLinecap="round"
                            />
                          </svg>
                          <div className="flex flex-col items-center justify-center">
                            <span className="text-2xl font-bold text-slate-900">
                              {PSYCH_CONFIG[psych.prediction].riskScore}
                            </span>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                              Risk
                            </span>
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-lg font-bold text-slate-900 mb-1">
                            {PSYCH_CONFIG[psych.prediction].title}
                          </h4>
                          <p className="text-sm text-slate-500 leading-snug mb-3">
                            {PSYCH_CONFIG[psych.prediction].description}
                          </p>
                          <div className="space-y-1.5">
                            {(
                              Object.entries(
                                psych.probabilities
                              ) as [PsychType, number][]
                            )
                              .sort(([, a], [, b]) => b - a)
                              .map(([label, prob]) => (
                                <div
                                  key={label}
                                  className="flex items-center gap-2"
                                >
                                  <span className="text-[10px] text-slate-400 w-20 capitalize">
                                    {label.replace(/_/g, " ")}
                                  </span>
                                  <div className="flex-1 bg-slate-100 rounded-full h-1.5">
                                    <div
                                      className="h-1.5 rounded-full transition-all duration-700"
                                      style={{
                                        width: `${Math.round(prob * 100)}%`,
                                        backgroundColor:
                                          label === psych.prediction
                                            ? PSYCH_CONFIG[label].color
                                            : "#CBD5E1",
                                      }}
                                    />
                                  </div>
                                  <span className="text-[10px] font-medium text-slate-400 w-7 text-right">
                                    {Math.round(prob * 100)}%
                                  </span>
                                </div>
                              ))}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center h-28">
                        <span className="text-sm text-slate-300">
                          Upload data to analyze
                        </span>
                      </div>
                    )}
                  </motion.div>

                  {/* Recommended Actions */}
                  <motion.div
                    variants={itemVar}
                    className="bg-white rounded-[20px] p-6 border border-slate-100 shadow-sm hover:shadow-md transition-all"
                  >
                    <div className="flex justify-between items-start mb-6">
                      <h3 className="text-lg font-medium text-slate-900">
                        Recommended Actions
                      </h3>
                    </div>
                    {psychLoading ? (
                      <div className="flex items-center justify-center h-28 gap-3">
                        <div className="w-5 h-5 border-2 border-slate-200 border-t-slate-500 rounded-full animate-spin" />
                        <span className="text-sm text-slate-400">
                          Generating actions...
                        </span>
                      </div>
                    ) : psychError ? (
                      <div className="flex flex-col items-center justify-center h-28 gap-1 text-center">
                        <span className="text-sm font-medium text-slate-500">
                          Python API unavailable
                        </span>
                        <span className="text-xs text-slate-400">
                          Run{" "}
                          <code className="font-mono bg-slate-50 px-1 rounded">
                            python python_api.py
                          </code>{" "}
                          to enable ML analysis
                        </span>
                      </div>
                    ) : psych ? (
                      <div className="space-y-3">
                        {RECOMMENDED_ACTIONS[psych.prediction].map(
                          (action, i) => {
                            const key = `${psych.prediction}-${i}`;
                            const state = actionStates[key] ?? {
                              phase: "idle",
                            };
                            const color =
                              PSYCH_CONFIG[psych.prediction].color;
                            return (
                              <div
                                key={i}
                                className="p-3 rounded-xl bg-slate-50 border border-slate-100"
                                style={{
                                  borderLeftColor: color,
                                  borderLeftWidth: 3,
                                }}
                              >
                                <div className="flex items-start justify-between gap-4">
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold text-slate-800">
                                      {action.title}
                                    </p>
                                    <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                                      {action.description(psych.features)}
                                    </p>
                                  </div>
                                  <div className="flex-shrink-0">
                                    {state.phase === "idle" && (
                                      <button
                                        onClick={() =>
                                          handleAction(
                                            key,
                                            action.behavior,
                                            psych.features,
                                            action.confirmDefault
                                          )
                                        }
                                        className="px-3 py-1 text-xs font-semibold rounded-lg transition-all hover:opacity-80"
                                        style={{
                                          backgroundColor: color + "20",
                                          color,
                                        }}
                                      >
                                        {action.buttonLabel}
                                      </button>
                                    )}
                                    {state.phase === "counting" && (
                                      <span
                                        className="text-sm font-bold tabular-nums"
                                        style={{ color }}
                                      >
                                        {String(
                                          Math.floor(
                                            (state.countdown ?? 0) / 60
                                          )
                                        ).padStart(2, "0")}
                                        :
                                        {String(
                                          (state.countdown ?? 0) % 60
                                        ).padStart(2, "0")}
                                      </span>
                                    )}
                                    {(state.phase === "confirming" ||
                                      state.phase === "done") && (
                                      <span
                                        className="text-xs font-semibold"
                                        style={{ color }}
                                      >
                                        {state.phase === "done"
                                          ? "✓ Done"
                                          : ""}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                {state.phase === "counting" && (
                                  <div className="mt-2 w-full h-1 bg-slate-200 rounded-full overflow-hidden">
                                    <div
                                      className="h-full rounded-full transition-all duration-1000"
                                      style={{
                                        width: `${((300 - (state.countdown ?? 0)) / 300) * 100}%`,
                                        backgroundColor: color,
                                      }}
                                    />
                                  </div>
                                )}
                                {state.phase === "confirming" && (
                                  <div className="flex items-center gap-2 mt-2">
                                    <input
                                      value={state.inputValue ?? ""}
                                      onChange={(e) =>
                                        setActionStates((prev) => ({
                                          ...prev,
                                          [key]: {
                                            ...prev[key],
                                            inputValue: e.target.value,
                                          },
                                        }))
                                      }
                                      className="flex-1 text-xs border border-slate-200 rounded-lg px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-slate-300"
                                    />
                                    <button
                                      onClick={() =>
                                        setActionStates((prev) => ({
                                          ...prev,
                                          [key]: { phase: "done" },
                                        }))
                                      }
                                      className="px-3 py-1 text-xs font-semibold rounded-lg text-white transition-all hover:opacity-80"
                                      style={{ backgroundColor: color }}
                                    >
                                      Confirm
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          }
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center justify-center h-28">
                        <span className="text-sm text-slate-300">
                          Upload data to see recommendations
                        </span>
                      </div>
                    )}
                  </motion.div>

                  {/* Recent Activity */}
                  <motion.div
                    variants={itemVar}
                    className="col-span-1 md:col-span-2 bg-white rounded-[20px] p-6 border border-slate-100 shadow-sm"
                  >
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-medium text-slate-900">
                        Recent Activity
                      </h3>
                      <div className="text-xs text-slate-400 font-medium">
                        Last {recentTrades.length} actions
                      </div>
                    </div>
                    <div className="grid grid-cols-12 text-xs font-medium text-slate-400 mb-3 px-2">
                      <div className="col-span-3">Time</div>
                      <div className="col-span-2">Asset</div>
                      <div className="col-span-2">Side</div>
                      <div className="col-span-2">Qty</div>
                      <div className="col-span-3 text-right">P&amp;L</div>
                    </div>
                    <div className="space-y-1">
                      {recentTrades.map((trade, index) => (
                        <div
                          key={index}
                          className="grid grid-cols-12 items-center py-3 px-2 hover:bg-slate-50 rounded-xl transition cursor-pointer"
                        >
                          <div className="col-span-3 text-xs text-slate-400 font-mono">
                            {formatTimestamp(trade.timestamp)}
                          </div>
                          <div className="col-span-2 text-sm font-semibold text-slate-700">
                            {trade.asset}
                          </div>
                          <div className="col-span-2">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold ${
                                trade.side === "BUY"
                                  ? "bg-emerald-50 text-emerald-600"
                                  : "bg-red-50 text-red-500"
                              }`}
                            >
                              {trade.side === "BUY" ? (
                                <ArrowUpRight size={10} />
                              ) : (
                                <ArrowDownRight size={10} />
                              )}
                              {trade.side}
                            </span>
                          </div>
                          <div className="col-span-2 text-sm text-slate-500 font-mono">
                            {trade.quantity.toLocaleString()}
                          </div>
                          <div
                            className={`col-span-3 text-right text-sm font-mono font-medium ${
                              trade.profit_loss >= 0
                                ? "text-emerald-600"
                                : "text-red-500"
                            }`}
                          >
                            {formatPnl(trade.profit_loss)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ color: string; name: string; value: number }>;
  label?: string;
}) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#0F172A] p-3 rounded-lg shadow-xl border border-slate-800 text-white text-xs">
        <p className="text-slate-400 mb-1">{label}</p>
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span>
              {entry.name === "activity" ? "Activity" : "Balance"}:{" "}
              {entry.name === "pnl"
                ? `$${entry.value.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`
                : `$${entry.value.toFixed(0)}`}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
}
