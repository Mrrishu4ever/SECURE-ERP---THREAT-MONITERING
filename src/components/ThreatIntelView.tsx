import React, { useState } from "react";
import { BlockedIp, ThreatEvent, Session, AccessRole } from "../types";
import { 
  ShieldAlert, UserX, UserCheck, AlertTriangle, Play, Pause, 
  Terminal, ShieldCheck, RefreshCw, Sparkles, AlertOctagon, HelpCircle, Eye, EyeOff
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import Markdown from "react-markdown";

interface ThreatProps {
  activeRole: AccessRole;
  blockedIps: BlockedIp[];
  threats: ThreatEvent[];
  sessions: Session[];
  onBlockIp: (ip: string, reason: string, severity: string) => void;
  onUnblockIp: (ip: string) => void;
  onRefreshStats: () => void;
}

export default function ThreatIntelView({
  activeRole,
  blockedIps,
  threats,
  sessions,
  onBlockIp,
  onUnblockIp,
  onRefreshStats
}: ThreatProps) {
  // Local state
  const [targetIp, setTargetIp] = useState("");
  const [blockReason, setBlockReason] = useState("Unsolicited repetitive endpoint scan trigger");
  const [blockSeverity, setBlockSeverity] = useState("HIGH");

  // Gemini Copilot State
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [copilotReport, setCopilotReport] = useState<string | null>(null);
  const [logsCategory, setLogsCategory] = useState("Full Security Incident Mapping Audit");
  const [copilotError, setCopilotError] = useState<string | null>(null);

  const authPermission = activeRole === "ADMIN" || activeRole === "SECURITY_ANALYST";

  const handleManualBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetIp) return;
    onBlockIp(targetIp, blockReason, blockSeverity);
    setTargetIp("");
    setBlockReason("Unsolicited repetitive endpoint scan trigger");
  };

  const handleInvokeCopilot = async () => {
    setCopilotLoading(true);
    setCopilotReport(null);
    setCopilotError(null);

    // Collect telemetry vectors
    const telemetryDataset = {
      threatEvents: threats.slice(0, 8),
      blockedIps: blockedIps.slice(0, 5),
      activeUserSessions: sessions
    };

    try {
      const res = await fetch("/api/gemini/analyze-threats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logsToAnalyze: telemetryDataset,
          contextType: logsCategory
        })
      });

      const data = await res.json();
      if (data.success) {
        setCopilotReport(data.report);
      } else {
        setCopilotError(data.error || "Failed to compile AI insights.");
      }
    } catch (err: any) {
      setCopilotError(err?.message || "Server connection fault on AI routing.");
    } finally {
      setCopilotLoading(false);
    }
  };

  return (
    <div className="space-y-6" id="threat-intel-tab-content">
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <Terminal className="h-5 w-5 text-red-500" />
          SOC Cyberthreat Command Console
        </h2>
        <p className="text-xs text-slate-400">Forensics incident tracking, physical IP sandboxing, and autonomous AI vulnerability scanning</p>
      </div>

      {/* Grid: Left column handles Telemetry lists, Right column handles Copilot & Firewall */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* TELEMETRY VIEWS (Col 2/3) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Recent Anomalies List */}
          <div className="p-5 bg-slate-950/85 border border-slate-850 rounded-2xl space-y-4">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-red-400" />
              Active System Threat Signatures (Host Telemetry)
            </h3>

            <div className="overflow-x-auto border border-slate-850/60 rounded-xl bg-slate-900/10">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-900 border-b border-slate-850 text-[10px] text-slate-450 font-mono uppercase tracking-widest">
                    <th className="p-3">IP Node</th>
                    <th className="p-3">Attack Signature Mapping</th>
                    <th className="p-3 text-right">Target Port</th>
                    <th className="p-3 text-right">Repetition</th>
                    <th className="p-3 text-center">Threat Rating</th>
                    <th className="p-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850 font-mono text-[11px]">
                  {threats.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-900/30">
                      <td className="p-3 font-bold text-slate-200">
                        <div>{t.sourceIp}</div>
                        <span className="text-[9px] text-slate-500 font-normal">{new Date(t.timestamp).toLocaleTimeString()}</span>
                      </td>
                      <td className="p-3 font-sans font-medium text-slate-300">{t.attackType}</td>
                      <td className="p-3 text-right text-slate-400">{t.targetPort}</td>
                      <td className="p-3 text-right font-extrabold text-slate-200">{t.attempts}</td>
                      <td className="p-3">
                        <div className="flex justify-center">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                            t.severity === "CRITICAL" ? "bg-red-500/10 text-red-400 border border-red-500/20" :
                            t.severity === "HIGH" ? "bg-orange-500/10 text-orange-400 border border-orange-500/20" :
                            "bg-amber-500/10 text-amber-400 border border-amber-550/20"
                          }`}>
                            {t.severity}
                          </span>
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex justify-center">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                            t.status === "BLOCKED" ? "bg-slate-800 text-slate-400 border border-slate-700" :
                            "bg-red-950 text-red-200 animate-pulse border border-red-800"
                          }`}>
                            {t.status}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Active Administrator Sessions */}
          <div className="p-5 bg-slate-950/85 border border-slate-850 rounded-2xl space-y-4">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Terminal className="h-4 w-4 text-emerald-400" />
              Active Session & Gateway Identity Auditing
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sessions.map((sess) => (
                <div key={sess.id} className="p-3 bg-slate-900/40 border border-slate-850 rounded-xl relative overflow-hidden flex flex-col justify-between">
                  <div className="absolute top-0 right-0 w-12 h-12 bg-emerald-500/[0.02] rounded-full blur-xl"></div>
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-[10px] font-mono">
                      <span className="text-slate-500">{sess.id}</span>
                      <span className="text-emerald-400 font-bold bg-emerald-950/50 px-2 py-0.5 rounded">ONLINE</span>
                    </div>
                    <p className="text-xs font-bold text-slate-200 font-sans">{sess.username.toUpperCase()} Ingress</p>
                    <p className="text-[11px] font-mono text-slate-440 text-slate-400">Tunnel IP: {sess.ip} • Region: {sess.location}</p>
                    <p className="text-[10px] font-mono text-slate-500">Agent: {sess.device}</p>
                  </div>
                  <p className="text-[9px] font-mono text-slate-500 border-t border-slate-850/50 pt-1.5 mt-2.5">
                    JWT Session initialization: {new Date(sess.activeSince).toLocaleTimeString()}
                  </p>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* SECURITY ACTIONS (Col 1/3) */}
        <div className="space-y-6">
          
          {/* INCIDENT INVESTIGATION CAPABILITIES CO-PILOT */}
          <div className="p-5 bg-gradient-to-br from-slate-950 via-slate-950 to-slate-900 border border-slate-850 rounded-2xl space-y-4 shadow-xl">
            <div className="flex items-center gap-2 text-slate-100">
              <Sparkles className="h-4 w-4 text-purple-400" />
              <h3 className="text-sm font-bold">Gemini Threat Copilot</h3>
            </div>
            <p className="text-xs text-slate-400 font-mono">Forensic audit syslog analysis. Deciphers attacks and drafts recommended enterprise system hardening scripts.</p>
            
            <div className="space-y-3 font-mono text-xs">
              <div>
                <label className="block text-slate-505 font-bold mb-1">Select Analysis Directive</label>
                <select
                  className="w-full bg-slate-900 border border-slate-800 text-xs text-slate-300 p-2 rounded outline-none"
                  value={logsCategory}
                  onChange={(e) => setLogsCategory(e.target.value)}
                >
                  <option value="Full Security Incident Mapping Audit">Full System Incident Assessment</option>
                  <option value="Credential Stuffing Prevention Checklist">Brute-Force & Credential Stuffing review</option>
                  <option value="ERP / GRN Tamper Forensics Audit">ERP catalog & GRN intake tampering checks</option>
                  <option value="Enterprise Security Filter hardening protocol">Stateless Auth Filter & Gateway hardening</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleInvokeCopilot}
                disabled={copilotLoading}
                className="w-full py-2.5 bg-gradient-to-r from-purple-700 to-indigo-700 hover:from-purple-600 hover:to-indigo-650 text-white font-bold rounded-lg transition-all shadow-lg hover:shadow-purple-700/10 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {copilotLoading ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Ingesting Telemetry...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" /> Invoke AI Threat Diagnostics
                  </>
                )}
              </button>
            </div>
          </div>

          {/* ACTIVE QUARANTINED IPS */}
          <div className="p-5 bg-slate-950 border border-slate-850 rounded-2xl space-y-4">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <UserX className="h-4 w-3.5 text-amber-500" />
              Firewall Sandboxing Sandbox List
            </h3>

            <div className="space-y-3 max-h-48 overflow-y-auto pr-1 font-mono text-xs">
              {blockedIps.length === 0 ? (
                <p className="text-slate-600 text-center py-6 italic">No IP node currently sandboxed.</p>
              ) : (
                blockedIps.map((b) => (
                  <div key={b.ip} className="p-2.5 bg-slate-900 border border-slate-850 rounded-lg flex items-start justify-between gap-3">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-1.5 text-red-400 font-bold">
                        <AlertTriangle className="h-3 w-3" />
                        {b.ip}
                        <span className="text-[8px] bg-red-950 text-red-300 border border-red-900 px-1 py-0.2 rounded font-mono">
                          {b.severity}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-350">{b.reason}</p>
                      <p className="text-[9px] text-slate-500 font-light leading-none">Blocked: {new Date(b.blockedAt).toLocaleTimeString()}</p>
                    </div>
                    {authPermission ? (
                      <button
                        onClick={() => onUnblockIp(b.ip)}
                        className="text-emerald-450 hover:text-emerald-350 text-[10px]"
                      >
                        Release
                      </button>
                    ) : (
                      <span className="text-slate-600 text-[9px]">W/O Perm</span>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Manual Quarantine Form */}
            {authPermission ? (
              <form onSubmit={handleManualBlock} className="p-3 bg-slate-900/40 border border-slate-850 rounded-xl space-y-3 font-mono text-xs">
                <p className="text-[10px] text-slate-400 font-bold uppercase">Manually Quarantine IP Address</p>
                <div>
                  <input
                    type="text"
                    required
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-slate-100 outline-none block"
                    placeholder="e.g. 198.51.100.41"
                    value={targetIp}
                    onChange={(e) => setTargetIp(e.target.value)}
                  />
                </div>
                <div>
                  <textarea
                    required
                    rows={2}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-slate-200 outline-none block text-[11px]"
                    placeholder="Forensic lock reason..."
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                  />
                </div>
                <div className="flex gap-2">
                  <select
                    className="bg-slate-950 border border-slate-800 text-slate-400 rounded p-2 flex-grow outline-none text-[11px]"
                    value={blockSeverity}
                    onChange={(e) => setBlockSeverity(e.target.value)}
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                  <button
                    type="submit"
                    className="p-2 bg-red-900 hover:bg-red-800 text-white font-bold rounded shadow transition-all block text-xs"
                  >
                    Hold IP
                  </button>
                </div>
              </form>
            ) : (
              <div className="text-[9px] text-slate-500 font-mono italic text-center">
                Manual IP isolation is restricted to SECURITY_ANALYST and ADMIN roles.
              </div>
            )}
          </div>

        </div>

      </div>

      {/* GEMINI DIAGNOSTIC COMPLIANCE REPORT MODAL FRAME */}
      <AnimatePresence>
        {copilotLoading && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="p-8 bg-slate-950 border border-slate-800 max-w-sm rounded-2xl shadow-2xl space-y-6 text-center font-mono"
            >
              <RefreshCw className="h-10 w-10 text-purple-400 animate-spin mx-auto" />
              <div className="space-y-2">
                <p className="text-sm font-bold text-slate-100">Quantum Intelligence Analyzer Active</p>
                <div className="text-[10px] text-slate-550 space-y-1 text-slate-400 leading-relaxed max-w-xs mx-auto">
                  <p>• Extracting firewall log markers...</p>
                  <p>• Matching syslog pattern definitions...</p>
                  <p>• Querying server Gemini 3.5 Security Engine...</p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {copilotReport && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="p-6 bg-slate-950 border border-slate-800 rounded-2xl relative shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-850 pb-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-purple-400" />
                <h4 className="text-sm font-bold text-slate-100 font-mono">Gemini Dynamic Security Analysis</h4>
              </div>
              <button 
                onClick={() => setCopilotReport(null)}
                className="text-xs text-slate-400 hover:text-white font-bold cursor-pointer"
              >
                Clear Report
              </button>
            </div>

            <div className="prose prose-invert max-w-none text-xs text-slate-300 font-sans leading-relaxed tracking-normal max-h-96 overflow-y-auto pr-2 gap-y-4">
              <div className="markdown-body">
                <Markdown>{copilotReport}</Markdown>
              </div>
            </div>
            
            <p className="text-[9px] text-slate-500 font-mono text-center pt-2">Forensic logs synthesized by Google Gemini Engine • Secure ERP</p>
          </motion.div>
        )}
      </AnimatePresence>

      {copilotError && (
        <div className="p-4 bg-red-950/20 border border-red-900 rounded-xl text-xs text-red-200 font-mono">
          <p className="font-bold">INVESTIGATION FAILURE REPORT:</p>
          <p className="mt-1">{copilotError}</p>
        </div>
      )}

    </div>
  );
}
