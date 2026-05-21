import React, { useEffect, useState } from "react";
import { 
  ResponsiveContainer, 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, 
  BarChart, Bar, Cell, PieChart, Pie, Legend
} from "recharts";
import { 
  ShieldAlert, Activity, Users, Box, AlertTriangle, Play, Pause, RefreshCw, Layers, Database
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { SecurityStats, ThreatEvent, AuditLog, Product, AccessRole } from "../types";

interface DashboardProps {
  activeRole: AccessRole;
  products: Product[];
  threats: ThreatEvent[];
  auditLogs: AuditLog[];
  stats: SecurityStats;
  onRefreshStats: () => void;
  onBlockIp: (ip: string, reason: string) => void;
}

export default function DashboardView({
  activeRole,
  products,
  threats,
  auditLogs,
  stats,
  onRefreshStats,
  onBlockIp
}: DashboardProps) {
  const [liveLogList, setLiveLogList] = useState<any[]>([]);
  const [sseStatus, setSseStatus] = useState<"CONNECTED" | "CONNECTING" | "DISCONNECTED">("DISCONNECTED");
  const [activeTabStats, setActiveTabStats] = useState<"CHART" | "ALERTS">("CHART");

  // SSE Stream Listening Link
  useEffect(() => {
    setSseStatus("CONNECTING");
    const eventSource = new EventSource("/api/security-feed");

    eventSource.onopen = () => {
      setSseStatus("CONNECTED");
    };

    eventSource.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.type === "INIT") {
          return;
        }

        // Add to live alerts feed on dashboard view
        setLiveLogList((prev) => [
          {
            id: `LIVE_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
            timestamp: new Date().toLocaleTimeString(),
            type: payload.type,
            details: payload.data,
            color: payload.type === "THREAT_NEW" || payload.type === "IP_BLOCKED" ? "text-red-400" : "text-amber-400"
          },
          ...prev.slice(0, 14)
        ]);

        // Auto trigger full stats reload on updates
        onRefreshStats();
      } catch (err) {
        console.error("Payload decoding failure:", err);
      }
    };

    eventSource.onerror = (err) => {
      console.error("SSE stream experienced drops. Resetting pipeline...");
      setSseStatus("DISCONNECTED");
    };

    return () => {
      eventSource.close();
    };
  }, []);

  // Format Recharts Telemetry
  const trendData = [
    { hour: "02:00", incidents: 5, logs: 124, audit: 22 },
    { hour: "04:00", incidents: 8, logs: 198, audit: 30 },
    { hour: "06:00", incidents: 12, logs: 247, audit: 45 },
    { hour: "08:00", incidents: 24, logs: 512, audit: 90 },
    { hour: "10:00", incidents: stats.activeThreats * 1.5 + 14, logs: 720, audit: 124 },
    { hour: "12:00", incidents: stats.activeThreats * 2, logs: 840, audit: 153 },
  ];

  const distributionPieData = [
    { name: "Critical Threats", value: stats.threatDistribution?.critical || 0, color: "#ef4444" },
    { name: "High Severity", value: stats.threatDistribution?.high || 0, color: "#f97316" },
    { name: "Medium Warning", value: stats.threatDistribution?.medium || 0, color: "#eab308" }
  ];

  // Low stock products
  const stockBarData = products
    .slice(0, 5)
    .map(p => ({
      name: p.name.length > 18 ? p.name.substring(0, 15) + "..." : p.name,
      Stock: p.qty,
      SafetyLimit: p.threshold
    }));

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  } as const;

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { type: "spring", stiffness: 100, damping: 16 }
    }
  } as const;

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6 relative" 
      id="dashboard-tab-content"
    >
      {/* Top Threat Alert Strip */}
      <motion.div 
        variants={itemVariants}
        className="p-4 bg-slate-900/90 border border-slate-800 rounded-xl flex flex-wrap items-center justify-between gap-4 shadow-2xl backdrop-blur-md relative overflow-hidden"
      >
        <div className="absolute inset-0 constellation-overlay opacity-30"></div>
        <div className="flex items-center gap-3 relative z-10">
          <span className="relative flex h-3 w-3">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${sseStatus === "CONNECTED" ? "bg-emerald-400" : "bg-red-400"}`}></span>
            <span className={`relative inline-flex rounded-full h-3 w-3 ${sseStatus === "CONNECTED" ? "bg-emerald-500" : "bg-red-500"}`}></span>
          </span>
          <div>
            <p className="text-xs text-slate-400 font-mono tracking-wider uppercase">Live SOC Pipeline Link</p>
            <p className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              Status: {sseStatus === "CONNECTED" ? (
                <span className="text-emerald-400 font-mono tracking-tight neon-emerald px-1.5 py-0.5 rounded text-xs font-bold">ACTIVE STREAM</span>
              ) : (
                "CONNECTING / RECONNECTING"
              )} 
              <span className="text-xs text-slate-505 text-slate-500 font-light font-mono">(Direct Server SSE Push)</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 relative z-10">
          <button 
            onClick={onRefreshStats} 
            className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-mono transition-all border border-slate-700 btn-hover-glow-blue"
          >
            <RefreshCw className="h-3 w-3" /> Force Poll Sync
          </button>
          <span className="text-xs font-mono px-2.5 py-1.2 bg-slate-800 text-slate-300 rounded border border-slate-700">
             Clearance: {activeRole}
          </span>
        </div>
      </motion.div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <motion.div 
          variants={itemVariants}
          className="p-5 blue-steel-card rounded-2xl relative overflow-hidden shadow-lg hover:border-slate-705 transition-all cursor-pointer"
        >
          <div className="absolute inset-0 constellation-overlay"></div>
          <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/5 rounded-full blur-2xl"></div>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-400 tracking-wide font-mono uppercase">Avg Threat Index</p>
            <ShieldAlert className="h-5 w-5 text-red-400" />
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white tracking-tight">{stats.avgThreatIndex}</span>
            <span className="text-xs text-red-400 font-light font-mono">/ 100 max</span>
          </div>
          <div className="mt-2 w-full bg-slate-800 rounded-full h-1.5">
            <div 
              className={`h-1.5 rounded-full ${stats.avgThreatIndex > 70 ? "bg-red-500" : stats.avgThreatIndex > 40 ? "bg-amber-500" : "bg-emerald-500"}`} 
              style={{ width: `${stats.avgThreatIndex}%` }}
            ></div>
          </div>
          <p className="mt-2 text-[10px] text-slate-500 font-mono">Calculated from un-isolated active ingress anomalies</p>
        </motion.div>

        {/* KPI 2 */}
        <motion.div 
          variants={itemVariants}
          className="p-5 blue-steel-card rounded-2xl relative overflow-hidden shadow-lg hover:border-slate-705 transition-all cursor-pointer"
        >
          <div className="absolute inset-0 constellation-overlay"></div>
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl"></div>
          <div className="flex items-center justify-between relative z-10">
            <p className="text-xs font-semibold text-slate-400 tracking-wide font-mono uppercase">IP Blacklist Quarantine</p>
            <AlertTriangle className="h-5 w-5 text-amber-500" />
          </div>
          <div className="mt-4 flex items-baseline gap-2 relative z-10">
            <span className="text-3xl font-extrabold text-amber-500 tracking-tight neon-amber px-2 py-0.5 rounded">{stats.blockedCount}</span>
            <span className="text-xs text-slate-400 font-mono">Nodes</span>
          </div>
          <div className="mt-3 text-xs text-slate-400 flex items-center gap-1.5 font-mono relative z-10">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse"></span>
            Automated firewall syncing active
          </div>
        </motion.div>

        {/* KPI 3 */}
        <motion.div 
          variants={itemVariants}
          className="p-5 blue-steel-card rounded-2xl relative overflow-hidden shadow-lg hover:border-slate-705 transition-all cursor-pointer"
        >
          <div className="absolute inset-0 constellation-overlay"></div>
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl"></div>
          <div className="flex items-center justify-between relative z-10">
             <p className="text-xs font-semibold text-slate-400 tracking-wide font-mono uppercase">Monitored Anomalies</p>
             <Activity className="h-5 w-5 text-emerald-400" />
          </div>
          <div className="mt-4 flex items-baseline gap-2 relative z-10">
            <span className="text-3xl font-extrabold text-emerald-400 tracking-tight neon-emerald px-1.5 py-0.5 rounded">{stats.activeThreats}</span>
            <span className="text-xs text-slate-500 font-mono">active traces</span>
          </div>
          <div className="mt-3 text-xs text-slate-400 flex items-center gap-1.5 font-mono relative z-10">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            Telemetry resolution delay &lt; 8ms
          </div>
        </motion.div>

        {/* KPI 4 */}
        <motion.div 
          variants={itemVariants}
          className="p-5 blue-steel-card rounded-2xl relative overflow-hidden shadow-lg hover:border-slate-705 transition-all cursor-pointer"
        >
          <div className="absolute inset-0 constellation-overlay"></div>
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl"></div>
          <div className="flex items-center justify-between relative z-10">
            <p className="text-xs font-semibold text-slate-400 tracking-wide font-mono uppercase">Low Inventory SKUs</p>
            <Box className="h-5 w-5 text-blue-400" />
          </div>
          <div className="mt-4 flex items-baseline gap-2 relative z-10">
            <span className="text-3xl font-extrabold text-blue-400 tracking-tight">
              {products.filter(p => p.qty < p.threshold).length}
            </span>
            <span className="text-xs text-slate-500 font-mono">SKUs alert</span>
          </div>
          <div className="mt-3 text-xs text-slate-405 text-slate-400 flex items-center gap-1.5 font-mono relative z-10">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-400 animate-pulse"></span>
            Safety warehouse trigger auto-active
          </div>
        </motion.div>
      </div>

      {/* Main Charts area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Core Security Area Chart */}
        <motion.div 
          variants={itemVariants}
          className="lg:col-span-2 p-5 blue-steel-card rounded-2xl flex flex-col shadow-2xl relative overflow-hidden"
        >
          <div className="absolute inset-0 constellation-overlay opacity-50"></div>
          <div className="relative z-10 flex flex-col h-full">
          <div className="flex justify-between items-center mb-4">
            <div>
              <p className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-red-400" />
                Network Anomalies & Traffic Telemetry (24h)
              </p>
              <p className="text-xs text-slate-500">Security event frequency mapped against incoming login attempts</p>
            </div>
            <div className="flex bg-slate-900 p-0.5 rounded-lg border border-slate-800">
              <button 
                onClick={() => setActiveTabStats("CHART")} 
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${activeTabStats === "CHART" ? "bg-slate-800 text-slate-100" : "text-slate-400 hover:text-slate-200"}`}
              >
                Telemetry Trend
              </button>
              <button 
                onClick={() => setActiveTabStats("ALERTS")} 
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${activeTabStats === "ALERTS" ? "bg-slate-800 text-slate-100 font-mono" : "text-slate-400 hover:text-slate-200"}`}
              >
                Live Feed Stream ({liveLogList.length})
              </button>
            </div>
          </div>

          <div className="h-72 w-full flex-grow flex items-center justify-center">
            {activeTabStats === "CHART" ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="incidentsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="logsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="hour" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: "#020617", border: "1px solid #334155", borderRadius: "10px" }}
                    labelStyle={{ color: "#94a3b8", fontFamily: "monospace" }}
                  />
                  <Area type="monotone" dataKey="incidents" name="Threat Events" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#incidentsGrad)" />
                  <Area type="monotone" dataKey="audit" name="Audit Signals" stroke="#3b82f6" strokeWidth={1.5} fillOpacity={1} fill="url(#logsGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full overflow-y-auto pr-1 flex flex-col font-mono text-xs text-slate-300 divide-y divide-slate-900 border border-slate-900 bg-slate-950/40 rounded-xl p-3">
                <AnimatePresence initial={false}>
                  {liveLogList.length === 0 ? (
                    <p className="text-slate-500 text-center py-12 italic">Listening to port 3000 threat events. Trigger alerts or wait for automated pulses...</p>
                  ) : (
                    liveLogList.map((log) => (
                      <motion.div 
                        key={log.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0 }}
                        className="py-2.5 flex items-start gap-2.5 transition-all"
                      >
                        <span className="text-slate-500 shrink-0 font-light">[{log.timestamp}]</span>
                        <div className="flex-1">
                          <span className={`font-bold mr-2 text-[10px] px-1.5 py-0.5 rounded bg-slate-900 ${log.color}`}>
                            {log.type}
                          </span>
                          <span className="text-slate-200">
                            {log.type === "THREAT_NEW" || log.type === "THREAT_UPDATE" ? (
                              `DETECTED: ${log.details.attackType} from IP: ${log.details.sourceIp} (Attempts: ${log.details.attempts})`
                            ) : log.type === "AUDIT_NEW" ? (
                              `${log.details.module} Module -> ${log.details.action}: ${log.details.detail}`
                            ) : (
                              JSON.stringify(log.details)
                            )}
                          </span>
                        </div>
                        {(log.type === "THREAT_NEW" || log.type === "THREAT_UPDATE") && log.details.status !== "BLOCKED" && (
                          <button 
                            onClick={() => onBlockIp(log.details.sourceIp, `Automated incident isolation: ${log.details.attackType}`)}
                            className="bg-red-950 hover:bg-red-900 border border-red-700 hover:border-red-600 text-red-200 hover:text-white px-2 py-0.5 rounded text-[10px] font-bold"
                          >
                            Block Node
                          </button>
                        )}
                      </motion.div>
                    ))
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
          </div>
        </motion.div>

        {/* Threat Distribution Pie */}
        <motion.div 
          variants={itemVariants}
          className="p-5 blue-steel-card rounded-2xl flex flex-col shadow-2xl relative overflow-hidden"
        >
          <div className="absolute inset-0 constellation-overlay opacity-55"></div>
          <div className="relative z-10 flex flex-col h-full">
          <p className="text-sm font-bold text-slate-100 flex items-center gap-2 mb-2">
            <Layers className="h-4 w-4 text-emerald-400" />
            Vulnerability Severity Vector
          </p>
          <p className="text-xs text-slate-500 mb-4">Percentage of currently active cyber threats by compliance levels</p>
          
          <div className="h-44 w-full flex items-center justify-center">
            {stats.activeThreats === 0 ? (
              <div className="text-center py-8">
                <p className="text-emerald-400 font-mono text-sm">✓ NO UNRESOLVED ACTIVE THREATS</p>
                <p className="text-xs text-slate-500 mt-2">All networks isolated inside standard secure guidelines.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distributionPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {distributionPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: "#020617", border: "1px solid #334155" }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="mt-4 space-y-2">
            {distributionPieData.map((d, idx) => (
              <div key={idx} className="flex justify-between items-center text-xs">
                <div className="flex items-center gap-2 font-mono text-slate-300">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: d.color }}></span>
                  {d.name}
                </div>
                <span className="font-bold text-slate-100 font-mono">{d.value}</span>
              </div>
            ))}
          </div>
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Inventory Warning chart */}
        <motion.div 
          variants={itemVariants}
          className="p-5 blue-steel-card rounded-2xl flex flex-col shadow-2xl relative overflow-hidden"
        >
          <div className="absolute inset-0 constellation-overlay opacity-30"></div>
          <div className="relative z-10 flex flex-col h-full">
            <p className="text-sm font-bold text-slate-100 flex items-center gap-2 mb-1">
              <Box className="h-4 w-4 text-blue-400" />
              ERP Inventory Stock Deficit Monitor
            </p>
            <p className="text-xs text-slate-500 mb-4">Stock capacity of core SKUs mapped against configured safety levels</p>
            
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stockBarData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#161f30" />
                  <XAxis dataKey="name" stroke="#4a5a73" fontSize={10} tickLine={false} />
                  <YAxis stroke="#4a5a73" fontSize={10} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: "#020617", border: "1px solid #1c2a47" }} />
                  <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Stock" name="Current Stock" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="SafetyLimit" name="Safety Threshold" fill="#dc2626" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </motion.div>

        {/* Real-time Audit Trail highlights */}
        <motion.div 
          variants={itemVariants}
          className="p-5 blue-steel-card rounded-2xl flex flex-col justify-between shadow-2xl relative overflow-hidden"
        >
          <div className="absolute inset-0 constellation-overlay opacity-30"></div>
          <div className="relative z-10 flex flex-col h-full justify-between">
          <div>
            <p className="text-sm font-bold text-slate-100 flex items-center gap-2 mb-1">
              <Database className="h-4 w-4 text-purple-400" />
              Central System Audit Trail highlights
            </p>
            <p className="text-xs text-slate-500 mb-4">Centralized ledger of user login, SKU edits, status updates, and blocks</p>
            
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {auditLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="p-2.5 bg-slate-900/50 border border-slate-850 rounded-lg flex items-start gap-2.5 transition-all hover:bg-slate-900">
                  <div className={`p-1.5 rounded-md mt-0.5 shrink-0 ${
                    log.severity === "CRITICAL" || log.severity === "HIGH" ? "bg-red-500/10 text-red-400 border border-red-500/20" : 
                    log.severity === "WARN" ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" :
                    "bg-slate-800 text-slate-300 border border-slate-705"
                  }`}>
                    <ShieldAlert className="h-3 w-3" />
                  </div>
                  <div className="flex-1 space-y-0.5">
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="text-slate-400 font-semibold">{log.module} Log / {log.action}</span>
                      <span className="text-slate-500 font-mono font-light">{new Date(log.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <p className="text-xs text-slate-200">{log.detail}</p>
                    <div className="flex gap-2 text-[9px] font-mono text-slate-500 pt-1">
                      <span>Actor: {log.username}</span>
                      <span>•</span>
                      <span>SRC: {log.ip}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <p className="text-[10px] text-slate-600 font-mono mt-4 text-right">Central cryptographic logging active • compliance verified</p>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
