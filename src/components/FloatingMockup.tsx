"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Inter, JetBrains_Mono } from "next/font/google";
import { motion, useSpring, useMotionValue, useTransform } from "framer-motion";
import { 
  ArrowUpRight, 
  Command, 
  Search, 
  Bell, 
  MoreHorizontal, 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  Activity, 
  Layers 
} from "lucide-react";

// Fonts
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

// OKLCH Colors
const colors = {
  white: "oklch(100% 0 0)",
  gray50: "oklch(98.5% 0.002 260)",
  gray100: "oklch(96% 0.004 260)",
  gray200: "oklch(92% 0.006 260)",
  gray300: "oklch(87% 0.008 260)",
  gray400: "oklch(70% 0.01 260)",
  green: "oklch(65% 0.2 145)",
  red: "oklch(60% 0.2 25)",
  blueLight: "oklch(96% 0.03 250)",
  blueLighter: "oklch(98% 0.015 250)",
};

const CANDLES = [
  { h: 140, l: 110, o: 120, c: 135 }, // Up
  { h: 138, l: 125, o: 135, c: 128 }, // Down
  { h: 145, l: 120, o: 128, c: 142 }, // Up
  { h: 155, l: 138, o: 142, c: 148 }, // Up
  { h: 150, l: 130, o: 148, c: 132 }, // Down
  { h: 142, l: 122, o: 132, c: 138 }, // Up
  { h: 160, l: 135, o: 138, c: 158 }, // Big Up
  { h: 165, l: 150, o: 158, c: 152 }, // Small Down
  { h: 158, l: 140, o: 152, c: 145 }, // Down
  { h: 175, l: 142, o: 145, c: 170 }, // Big Up (Breakout)
  { h: 172, l: 160, o: 170, c: 165 }, // Consolidation
];

const BIDS = [
  { price: "42,150.50", size: "1.24", total: "1.24", fill: 90 },
  { price: "42,148.00", size: "0.50", total: "1.74", fill: 40 },
  { price: "42,145.20", size: "2.10", total: "3.84", fill: 75 },
  { price: "42,142.10", size: "0.85", total: "4.69", fill: 30 },
];

const ASKS = [
  { price: "42,155.00", size: "0.45", total: "0.45", fill: 20 },
  { price: "42,158.50", size: "1.10", total: "1.55", fill: 50 },
  { price: "42,162.00", size: "3.20", total: "4.75", fill: 85 },
  { price: "42,165.00", size: "0.90", total: "5.65", fill: 35 },
];

// Candlestick data (just heights and colors)
const candles = [
  { open: 60, close: 75, high: 80, low: 55, up: true },
  { open: 75, close: 65, high: 78, low: 60, up: false },
  { open: 65, close: 80, high: 85, low: 62, up: true },
  { open: 80, close: 70, high: 82, low: 65, up: false },
  { open: 70, close: 85, high: 90, low: 68, up: true },
  { open: 85, close: 78, high: 88, low: 75, up: false },
  { open: 78, close: 92, high: 95, low: 76, up: true },
  { open: 92, close: 88, high: 94, low: 85, up: false },
  { open: 88, close: 95, high: 100, low: 86, up: true },
  { open: 95, close: 82, high: 97, low: 80, up: false },
  { open: 82, close: 90, high: 93, low: 80, up: true },
  { open: 90, close: 98, high: 102, low: 88, up: true },
];

export default function FloatingDashboard() {
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [10, -10]), { stiffness: 150, damping: 20 });
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-10, 10]), { stiffness: 150, damping: 20 });

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const xPct = mouseX / width - 0.5;
    const yPct = mouseY / height - 0.5;
    x.set(xPct);
    y.set(yPct);
  };

  return (
    <div
      className="hidden lg:flex lg:w-[55%] bg-gray-50 relative p-12 overflow-hidden items-center justify-center"
      onMouseMove={handleMouseMove}
    >
      {/* Abstract Background Grid */}
      <div className="absolute inset-0 z-0 opacity-[0.05]"
        style={{ backgroundImage: "radial-gradient(#000 1px, transparent 1px)", backgroundSize: "32px 32px" }}>
      </div>

      {/* 3D Container */}
      <div className="relative w-full max-w-[900px] perspective-[2000px]">
        <motion.div
          style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
          initial={{ scale: 0.9, opacity: 0, rotateX: 10 }}
          animate={{ scale: 1, opacity: 1, rotateX: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="relative bg-white rounded-2xl shadow-[0_50px_100px_-20px_rgba(50,50,93,0.15),0_30px_60px_-30px_rgba(0,0,0,0.1)] border border-gray-200 aspect-[16/10] overflow-hidden flex flex-col"
        >

          {/* Dashboard Header */}
          <div className="h-14 border-b border-gray-100 flex items-center justify-between px-6 bg-white z-10">
            <div className="flex items-center gap-4">
              {/* <div className="flex items-center gap-2 text-gray-900 font-semibold">
                <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center text-white text-xs">₿</div>
                <span>BTC-USD</span>
                <span className="text-gray-300 font-light">/</span>
                <span className="text-gray-500 font-mono">Perpetual</span>
              </div> */}
              <div className="h-4 w-[1px] bg-gray-200"></div>
              <div className="flex items-center gap-2 font-mono text-sm">
                <span className="text-emerald-600">$42,154.20</span>
                <span className="text-emerald-600 text-xs bg-emerald-50 px-1.5 py-0.5 rounded">+1.24%</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-md px-2 py-1.5 text-xs text-gray-500">
                <span className="font-medium text-gray-900">1H</span>
                <span>4H</span>
                <span>1D</span>
              </div>
              <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500">
                <Bell size={14} />
              </div>
            </div>
          </div>

          <div className="flex flex-1 overflow-hidden">
            {/* Sidebar */}
            <div className="w-14 border-r border-gray-100 flex flex-col items-center py-6 gap-6 bg-gray-50/50">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Activity size={20} /></div>
              <div className="p-2 text-gray-400 hover:text-gray-600"><Layers size={20} /></div>
              <div className="p-2 text-gray-400 hover:text-gray-600"><Wallet size={20} /></div>
              <div className="flex-1"></div>
              <div className="p-2 text-gray-400 hover:text-gray-600"><MoreHorizontal size={20} /></div>
            </div>

            {/* Main Chart Area */}
            <div className="flex-1 p-6 relative flex flex-col">
              {/* Chart Toolbar */}
              <div className="flex justify-between items-center mb-6">
                <div className="flex gap-4 text-xs font-medium text-gray-400">
                  <span className="text-gray-900 border-b-2 border-blue-500 pb-1">Price</span>
                  <span>Depth</span>
                  <span>Funding</span>
                </div>
                <div className="flex gap-2 text-xs text-gray-400">
                  <span>O: <span className="font-mono text-gray-600">42,120</span></span>
                  <span>H: <span className="font-mono text-gray-600">42,180</span></span>
                  <span>L: <span className="font-mono text-gray-600">42,050</span></span>
                </div>
              </div>

              {/* Candlestick Visualization */}
              <div className="flex-1 flex items-end justify-between px-4 pb-4 gap-2 border-b border-gray-100 border-dashed relative">
                {/* Grid Lines */}
                <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20">
                  <div className="w-full h-[1px] bg-gray-300"></div>
                  <div className="w-full h-[1px] bg-gray-300"></div>
                  <div className="w-full h-[1px] bg-gray-300"></div>
                  <div className="w-full h-[1px] bg-gray-300"></div>
                </div>

                {CANDLES.map((c, i) => {
                  const isUp = c.c >= c.o;
                  const height = Math.abs(c.c - c.o);
                  const wickHeight = c.h - c.l;
                  const colorClass = isUp ? "bg-emerald-500" : "bg-rose-500";
                  const wickColorClass = isUp ? "bg-emerald-500/50" : "bg-rose-500/50";

                  return (
                    <div key={i} className="flex-1 flex flex-col items-center justify-center h-full relative group">
                      {/* Tooltip Hover Mockup */}
                      <div className="opacity-0 group-hover:opacity-100 absolute -top-8 bg-gray-900 text-white text-[10px] px-2 py-1 rounded transition-opacity whitespace-nowrap z-20 font-mono">
                        {c.c.toLocaleString()}
                      </div>

                      {/* Wick */}
                      <div className={`w-[1px] absolute ${wickColorClass}`} style={{ height: `${wickHeight * 1.5}%`, bottom: `${(c.l - 100) * 1.5}%` }}></div>

                      {/* Body */}
                      <div
                        className={`w-[60%] rounded-[1px] z-10 ${colorClass}`}
                        style={{
                          height: `${Math.max(height * 1.5, 2)}%`, // Min height for vis
                          bottom: `${(Math.min(c.o, c.c) - 100) * 1.5}%`,
                          position: 'absolute'
                        }}
                      ></div>
                    </div>
                  )
                })}
              </div>

              {/* Time Axis */}
              <div className="h-6 flex justify-between px-4 text-[10px] text-gray-400 font-mono pt-2">
                <span>12:00</span>
                <span>14:00</span>
                <span>16:00</span>
                <span>18:00</span>
                <span>20:00</span>
              </div>
            </div>

            {/* Order Book Panel (Right) */}
            <div className="w-[280px] border-l border-gray-100 bg-gray-50/30 flex flex-col">
              <div className="h-10 flex items-center px-4 border-b border-gray-100 justify-between">
                <span className="text-xs font-semibold text-gray-700">Order Book</span>
                <MoreHorizontal size={14} className="text-gray-400" />
              </div>

              <div className="flex-1 p-3 overflow-hidden font-mono text-[11px]">
                {/* Headers */}
                <div className="flex justify-between text-gray-400 mb-2 px-1 text-[10px]">
                  <span>Price</span>
                  <span>Size</span>
                </div>

                {/* Asks (Sell) - Red */}
                <div className="flex flex-col-reverse gap-[1px] mb-2">
                  {ASKS.map((ask, i) => (
                    <div key={i} className="relative flex justify-between py-1 px-1 group cursor-pointer hover:bg-gray-100 rounded-sm">
                      <div className="absolute top-0 right-0 bottom-0 bg-rose-100 opacity-40 rounded-sm transition-all" style={{ width: `${ask.fill}%` }}></div>
                      <span className="text-rose-500 relative z-10">{ask.price}</span>
                      <span className="text-gray-600 relative z-10">{ask.size}</span>
                    </div>
                  ))}
                </div>

                {/* Spread */}
                <div className="py-3 flex items-center justify-center gap-2 border-y border-gray-100 my-1 bg-white">
                  <span className="text-lg font-bold text-gray-900 tracking-tighter">42,154.20</span>
                  <ArrowUpRight size={14} className="text-emerald-500" />
                </div>

                {/* Bids (Buy) - Green */}
                <div className="flex flex-col gap-[1px] mt-2">
                  {BIDS.map((bid, i) => (
                    <div key={i} className="relative flex justify-between py-1 px-1 group cursor-pointer hover:bg-gray-100 rounded-sm">
                      <div className="absolute top-0 right-0 bottom-0 bg-emerald-100 opacity-40 rounded-sm" style={{ width: `${bid.fill}%` }}></div>
                      <span className="text-emerald-600 relative z-10">{bid.price}</span>
                      <span className="text-gray-600 relative z-10">{bid.size}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Button */}
              <div className="p-4 border-t border-gray-100 bg-white">
                <button className="w-full py-2.5 bg-gray-900 text-white rounded-lg text-xs font-semibold shadow-lg shadow-gray-200 hover:scale-[1.02] active:scale-[0.98] transition-all">
                  Connect Wallet
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}