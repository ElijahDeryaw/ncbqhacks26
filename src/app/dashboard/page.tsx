"use client";

import { useRouter } from "next/navigation";
import React, { useState, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Bell,
  ChevronRight,
  LogOut,
  Upload,
  ArrowUpRight,
  ArrowDownRight,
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

function parseCSV(text: string): TradeRow[] {
  const lines = text.trim().split("\n");
  return lines
    .slice(1)
    .filter((l) => l.trim())
    .map((line) => {
      const vals = line.split(",");
      return {
        timestamp: new Date(vals[0].trim()),
        asset: vals[1].trim(),
        side: vals[2].trim() as "BUY" | "SELL",
        quantity: parseFloat(vals[3]),
        entry_price: parseFloat(vals[4]),
        exit_price: parseFloat(vals[5]),
        profit_loss: parseFloat(vals[6]),
        balance: parseFloat(vals[7]),
      };
    });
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
  if (trades.length === 0) return Array(bars).fill({ height: 20, buyRatio: 0.5 });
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
    return { count: inBucket.length, buyRatio: inBucket.length > 0 ? buys / inBucket.length : 0.5 };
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

export default function DashboardPage() {
  const router = useRouter();
  const [timeRange, setTimeRange] = useState("Today");
  const [trades, setTrades] = useState<TradeRow[] | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState("");

  const handleLogout = () => router.push("/");

  const processFile = useCallback((file: File) => {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const parsed = parseCSV(text);
      setTrades(parsed);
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
  const histBars = trades ? buildHistogramBars(trades, 24) : [];
  const recentTrades = trades ? trades.slice(-5).reverse() : [];
  const lastBalance = trades ? trades[trades.length - 1]?.balance ?? 0 : 0;

  return (
    <div className="flex justify-center min-h-screen bg-white font-sans text-slate-900 pt-6 pb-20 px-4 md:px-8">
      <div className="w-full max-w-[1080px] space-y-8">
        {/* Navigation */}
        <nav className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div
              className="w-7 h-7 rotate-45 flex items-center justify-center rounded-[3px]"
              style={{
                background: `linear-gradient(135deg, ${colors.primary500}, ${colors.primary600})`,
                boxShadow: `0 2px 8px oklch(55% 0.18 250 / 0.3)`,
              }}
            />
            <span
              className="text-xl font-bold tracking-tight"
              style={{ color: colors.gray900 }}
            >
              NeuroTrade
            </span>
          </div>
          <div className="flex items-center gap-4">
            <button className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-600 transition shadow-sm">
              <Bell size={18} />
            </button>
            <div
              onClick={handleLogout}
              className="w-9 h-9 bg-indigo-50 border border-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-medium text-sm shadow-sm cursor-pointer hover:bg-red-50 hover:text-red-500 transition-colors group relative"
              title="Logout"
            >
              <span className="group-hover:hidden">EL</span>
              <LogOut size={16} className="hidden group-hover:block" />
            </div>
          </div>
        </nav>

        {!trades ? (
          /* Upload / Landing State */
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="flex flex-col items-center justify-center min-h-[70vh] gap-8"
          >
            <div className="text-center">
              <h1 className="text-3xl font-semibold text-slate-900 tracking-tight mb-2">
                Hello Elijah, let&apos;s analyze your trading activity
              </h1>
              <p className="text-slate-500 text-base">
                Drop your trading CSV export to get started
              </p>
            </div>
            <div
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
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="space-y-8"
          >
            {/* Header */}
            <header className="flex flex-col md:flex-row justify-between items-end md:items-center gap-4">
              <div>
                <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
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
                  onClick={() => setTrades(null)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-700 border border-slate-200 rounded-lg transition"
                >
                  Load new file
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
            </header>

            {/* Main Chart */}
            <div className="relative w-full h-[320px] bg-white/30 rounded-xl p-4">
              <div className="absolute top-4 right-4 z-10 flex gap-6 bg-white/80 backdrop-blur-sm px-3 py-1 rounded-lg border border-slate-100 shadow-sm">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-0.5 bg-slate-400"></span>
                  <span className="text-xs font-medium text-slate-500">Balance ($)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#5D5FEF]"></span>
                  <span className="text-xs font-medium text-slate-500">Activity</span>
                </div>
              </div>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData}>
                  <defs>
                    <linearGradient id="colorActivity" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#5D5FEF" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#5D5FEF" stopOpacity={0} />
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
            </div>

            {/* Insight Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Trading Rate */}
              <div className="bg-white rounded-[20px] p-6 border border-slate-100 shadow-sm hover:shadow-md transition-all group">
                <div className="flex justify-between items-start mb-6">
                  <h3 className="text-lg font-medium text-slate-900">
                    Trading Rate
                  </h3>
                  <button className="flex items-center gap-1 px-3 py-1 bg-slate-50 border border-slate-100 rounded-full text-xs font-medium text-slate-500 group-hover:text-indigo-600 transition-colors">
                    Details <ChevronRight size={12} />
                  </button>
                </div>
                <div className="flex items-end justify-between h-20 w-full px-1 gap-[2px]">
                  {histBars.map((bar, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-t-[1px] transition-all duration-700 ease-out"
                      style={{
                        height: `${bar.height}%`,
                        backgroundColor:
                          bar.buyRatio > 0.5
                            ? "#10B981"
                            : bar.buyRatio < 0.5
                            ? "#F87171"
                            : "#94A3B8",
                        opacity: 0.75,
                      }}
                    />
                  ))}
                </div>
                <div className="flex justify-between mt-4 items-center">
                  <div className="flex gap-4">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                      <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                        Buy
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full bg-red-400"></div>
                      <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                        Sell
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-medium text-slate-400">
                    {trades.length.toLocaleString()} total trades
                  </span>
                </div>
                <div className="flex justify-between mt-3 px-1">
                  <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                    Start
                  </span>
                  <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider">
                    End
                  </span>
                </div>
              </div>

              {/* Psychology Card (not yet implemented) */}
              <div className="bg-white rounded-[20px] p-6 border border-slate-100 shadow-sm hover:shadow-md transition-all group">
                <div className="flex justify-between items-start mb-6">
                  <h3 className="text-lg font-medium text-slate-900">
                    Psychology Score
                  </h3>
                  <button className="flex items-center gap-1 px-3 py-1 bg-slate-50 border border-slate-100 rounded-full text-xs font-medium text-slate-500 group-hover:text-amber-600 transition-colors">
                    Analysis <ChevronRight size={12} />
                  </button>
                </div>
                <div className="flex flex-col sm:flex-row items-center gap-10">
                  <div className="relative w-32 h-32 flex-shrink-0 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90 absolute">
                      <circle
                        cx="64"
                        cy="64"
                        r="58"
                        stroke="#F1F5F9"
                        strokeWidth="12"
                        fill="none"
                      />
                      <circle
                        cx="64"
                        cy="64"
                        r="58"
                        stroke="#F59E0B"
                        strokeWidth="12"
                        fill="none"
                        strokeDasharray="364"
                        strokeDashoffset="210"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="flex flex-col items-center justify-center">
                      <span className="text-3xl font-bold text-slate-900">
                        42
                      </span>
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-tighter">
                        Risk
                      </span>
                    </div>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-xl font-bold text-slate-900 mb-2">
                      Loss Aversion
                    </h4>
                    <p className="text-sm text-slate-500 leading-snug">
                      You are holding losing positions{" "}
                      <strong className="text-slate-900 font-bold">
                        4x longer
                      </strong>{" "}
                      than winners today, significantly impacting your net P&L.
                    </p>
                  </div>
                </div>
              </div>

              {/* Recent Activity */}
              <div className="col-span-1 md:col-span-2 bg-white rounded-[20px] p-6 border border-slate-100 shadow-sm">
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
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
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
