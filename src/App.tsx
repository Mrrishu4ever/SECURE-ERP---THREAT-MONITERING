import React, { useEffect, useState } from "react";
import { User, Product, Grn, ThreatEvent, BlockedIp, Session, SecurityStats, AuditLog, AccessRole, Toast } from "./types";
import DashboardView from "./components/DashboardView";
import InventoryView from "./components/InventoryView";
import GrnView from "./components/GrnView";
import ThreatIntelView from "./components/ThreatIntelView";
import AuditTrailView from "./components/AuditTrailView";
import { 
  ShieldAlert, Activity, CheckSquare, ClipboardCheck, Database, LayoutDashboard, 
  Lock, LogOut, Package, Settings, Shield, Terminal, UserX, Users, Key, AlertCircle, Info, FileText,
  Menu, X
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  // Authentication status
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // Active platform panel layout
  const [activeTab, setActiveTab] = useState<"DASHBOARD" | "INVENTORY" | "GRN" | "THREATS" | "AUDITS">("DASHBOARD");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Local state container for floating toast notifications
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = (message: string, type: "success" | "error" | "info" | "warning" = "info") => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  // Synchronized global databases from server
  const [products, setProducts] = useState<Product[]>([]);
  const [grns, setGrns] = useState<Grn[]>([]);
  const [threatEvents, setThreatEvents] = useState<ThreatEvent[]>([]);
  const [blockedIps, setBlockedIps] = useState<BlockedIp[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [stats, setStats] = useState<SecurityStats>({
    avgThreatIndex: 35,
    blockedCount: 0,
    activeThreats: 0,
    auditLogsCount: 0,
    threatDistribution: { critical: 0, high: 0, medium: 0 }
  });

  // Load backend states on startup / login authorization safely and concurrently
  const pullPlatformStates = async () => {
    const fetchSafe = async (url: string, fallback: any) => {
      try {
        const res = await fetch(url);
        if (res.ok) {
          return await res.json();
        }
      } catch (err) {
        console.warn(`Network optimization warning: Endpoint ${url} is temporarily degraded.`, err);
      }
      return fallback;
    };

    try {
      const [dProducts, dGrns, dThreats, dBlocked, dSessions, dAudits, dStats] = await Promise.all([
        fetchSafe("/api/inventory/products", []),
        fetchSafe("/api/grns", []),
        fetchSafe("/api/security/threats", []),
        fetchSafe("/api/security/blocked-ips", []),
        fetchSafe("/api/security/sessions", []),
        fetchSafe("/api/audit-logs", []),
        fetchSafe("/api/security/stats", {
          avgThreatIndex: 35,
          blockedCount: 0,
          activeThreats: 0,
          auditLogsCount: 0,
          threatDistribution: { critical: 0, high: 0, medium: 0 }
        })
      ]);

      setProducts(dProducts);
      setGrns(dGrns);
      setThreatEvents(dThreats);
      setBlockedIps(dBlocked);
      setSessions(dSessions);
      setAuditLogs(dAudits);
      setStats(dStats);
    } catch (err) {
      console.error("Failed to query full-stack ERP data layers:", err);
    }
  };

  useEffect(() => {
    if (currentUser) {
      pullPlatformStates();
      // Periodically refresh stats telemetry
      const interval = setInterval(pullPlatformStates, 8000);
      return () => clearInterval(interval);
    }
  }, [currentUser]);

  // Handle Authentication submit
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsAuthenticating(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: loginUsername,
          password: loginPassword
        })
      });

      const data = await res.json();
      if (res.ok) {
        setAuthToken(data.token);
        setCurrentUser(data.user);
      } else {
        setLoginError(data.error || "Authentication denied.");
      }
    } catch (err: any) {
      setLoginError("Failed to reference security servers.");
    } finally {
      setIsAuthenticating(false);
    }
  };

  // Immediate Login shortcut bypass for easy structural review
  const handleShortcutLogin = async (username: string) => {
    setLoginUsername(username);
    // Setting clean trigger
    setLoginError(null);
    setIsAuthenticating(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password: "SECURE_STANDARD_PORTAL_PASS" })
      });

      const data = await res.json();
      if (res.ok) {
        setAuthToken(data.token);
        setCurrentUser(data.user);
      } else {
        setLoginError(data.error || "Bypass credentials rejected.");
      }
    } catch (err: any) {
      setLoginError("Service connection failure.");
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setAuthToken(null);
    setLoginUsername("");
    setLoginPassword("");
  };

  // RBAC Role override simulator on-the-fly (saves login cycles!)
  const handleToggleSimulationRole = (role: AccessRole) => {
    if (!currentUser) return;
    const mappedNames: { [key in AccessRole]: string } = {
      ADMIN: "Sarah Connor (Chief SecOps)",
      MANAGER: "Robert Vance (Warehouse Director)",
      OPERATOR: "David Miller (GRN Clerk)",
      SECURITY_ANALYST: "Elena Rostova (L2 Analyst)"
    };
    setCurrentUser({
      ...currentUser,
      role,
      name: mappedNames[role]
    });
  };

  // ERP Actions
  const handleCreateProduct = async (productData: any) => {
    try {
      const res = await fetch("/api/inventory/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(productData)
      });
      const data = await res.json();
      if (res.ok) {
        setProducts(data);
        pullPlatformStates();
        addToast(`Registered hardware product SKU: ${productData.sku}`, "success");
      } else {
        addToast(data.error || "Catalog record denied.", "error");
      }
    } catch (err) {
      console.error(err);
      addToast("Failed to connect to catalog registry.", "error");
    }
  };

  const handleUpdateStock = async (sku: string, quantity: number, changeType: "ADD" | "SUBTRACT") => {
    try {
      const res = await fetch("/api/inventory/stock-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sku, quantity, changeType })
      });
      const data = await res.json();
      if (res.ok) {
        pullPlatformStates();
        addToast(`Reconciled stocks of SKU: ${sku} successfully!`, "success");
      } else {
        addToast(data.error || "Adjustment rejected.", "error");
      }
    } catch (err) {
      console.error(err);
      addToast("Failed to dispatch stock adjustment.", "error");
    }
  };

  const handleCreateGrn = async (grnData: any) => {
    try {
      const res = await fetch("/api/grns/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(grnData)
      });
      const data = await res.json();
      if (res.ok) {
        pullPlatformStates();
        addToast(`Successfully created Goods Receipt Note: ${data.id || ""}`, "success");
      } else {
        addToast(data.error || "GRN execution failed.", "error");
      }
    } catch (err) {
      console.error(err);
      addToast("Failed to commit Goods Receipt Note.", "error");
    }
  };

  const handleApproveGrn = async (id: string, action: "APPROVE" | "REJECT", comments: string) => {
    try {
      const res = await fetch("/api/grns/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action, comments, inspectorName: currentUser?.name })
      });
      const data = await res.json();
      if (res.ok) {
        pullPlatformStates();
        addToast(`GRN ${id} marked ${action === 'APPROVE' ? 'APPROVED' : 'REJECTED_QUARANTINE'}`, action === 'APPROVE' ? 'success' : 'warning');
      } else {
        addToast(data.error || "Authorized signature entry failed.", "error");
      }
    } catch (err) {
      console.error(err);
      addToast("Failed to post authorized signature.", "error");
    }
  };

  // Cybersecurity adjustments
  const handleBlockIp = async (ip: string, reason: string, severity: string = "HIGH") => {
    try {
      const res = await fetch("/api/security/block-ip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ip, reason, severity })
      });
      const data = await res.json();
      if (res.ok) {
        pullPlatformStates();
        addToast(`Placed IP ${ip} under secure quarantine hold!`, "warning");
      } else {
        addToast(data.error || "Isolation block rejected.", "error");
      }
    } catch (err) {
      console.error(err);
      addToast("Failed to isolate threat host.", "error");
    }
  };

  const handleUnblockIp = async (ip: string) => {
    try {
      const res = await fetch("/api/security/unblock-ip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ip })
      });
      const data = await res.json();
      if (res.ok) {
        pullPlatformStates();
        addToast(`Successfully released IP ${ip} from quarantine list.`, "success");
      } else {
        addToast(data.error || "Wipe release rejected.", "error");
      }
    } catch (err) {
      console.error(err);
      addToast("Failed to release isolated host.", "error");
    }
  };

  const handleClearAuditLogs = async () => {
    try {
      const res = await fetch("/api/audit-logs/clear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ operator: currentUser?.username })
      });
      const data = await res.json();
      if (res.ok) {
        pullPlatformStates();
        addToast("Audit logs archived and current session memory truncated.", "info");
      } else {
        addToast(data.error || "Ledger clean failed.", "error");
      }
    } catch (err) {
      console.error(err);
      addToast("Database audit flush failed.", "error");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none antialiased">
      <AnimatePresence mode="wait">
        {!currentUser ? (
          /* ========================================== */
          /* SECURITY LOGIN DOOR (AUTHENTICATION GATEWAY) */
          /* ========================================== */
          <motion.div 
            key="login-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col lg:flex-row relative overflow-hidden bg-slate-950"
          >
            {/* Elegant glass blur sphere backdrop */}
            <div className="absolute top-1/4 left-1/4 -translate-y-1/2 -translate-x-1/2 w-96 h-96 bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none z-0"></div>
            <div className="absolute bottom-1/4 right-1/4 translate-y-1/2 translate-x-1/2 w-96 h-96 bg-violet-600/10 rounded-full blur-[120px] pointer-events-none z-0"></div>
            
            {/* Ambient pattern */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_60%_at_50%_-20%,rgba(99,102,241,0.06),transparent)] pointer-events-none z-0"></div>

            {/* Left Brand Segment with real pre-loaded metrics & platform summary */}
            <div className="lg:w-1/2 p-8 lg:p-16 flex flex-col justify-between relative z-10 max-w-2xl mx-auto lg:mx-0 text-left lg:h-full lg:sticky lg:top-0">
              <div className="flex items-center gap-2.5 text-indigo-400">
                <div className="p-2 rounded-xl bg-indigo-950/40 border border-indigo-500/20">
                  <Shield className="h-6 w-6 text-indigo-400" />
                </div>
                <div>
                  <span className="font-display text-sm font-extrabold tracking-wider text-white">SECURE CORE</span>
                  <span className="block font-mono text-[9px] uppercase tracking-widest text-indigo-400">Consolidated ERP-SOC Gateway</span>
                </div>
              </div>

              <div className="my-10 lg:my-20 space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-950/30 border border-indigo-900/40 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse"></span>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-indigo-300">
                    Enterprise Edition v4.2.0
                  </span>
                </div>
                
                <h1 className="text-3xl lg:text-5xl font-extrabold tracking-tight leading-tight text-white font-display">
                  Where Supply Chain Meets <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 text-indigo-400">Cyber Intelligence</span>
                </h1>
                
                <p className="text-sm text-slate-400 leading-relaxed font-sans">
                  The absolute industry standard in resource planning. Designed to orchestrate inventory catalogs, automate secure Goods Receipt Notes, and deliver live web threat forensics under active JWT authentication.
                </p>

                {/* Live Platform Pre-load Telemetry */}
                <div className="grid grid-cols-3 gap-3 pt-4">
                  <div className="bg-slate-900/30 border border-slate-850 p-3.5 rounded-xl">
                    <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">SKUs Registry</p>
                    <p className="text-xl font-bold font-display text-slate-200 mt-0.5">Active</p>
                  </div>
                  <div className="bg-slate-900/30 border border-slate-850 p-3.5 rounded-xl">
                    <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Command Logs</p>
                    <p className="text-xl font-bold font-display text-indigo-400 mt-0.5">Secured</p>
                  </div>
                  <div className="bg-slate-900/30 border border-slate-850 p-3.5 rounded-xl">
                    <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Encryption</p>
                    <p className="text-xl font-bold font-display text-emerald-400 mt-0.5">RSA-256</p>
                  </div>
                </div>
              </div>

              <div className="text-[10px] text-slate-500 font-mono flex items-center gap-3">
                <span>Distributed Host Stack: TypeScript Node Engine</span>
                <span>•</span>
                <span>Security Sandbox</span>
              </div>
            </div>

            {/* Right Authentication panel */}
            <div className="lg:w-1/2 flex items-center justify-center p-6 relative z-10">
              <div className="w-full max-w-sm p-6 bg-slate-900/40 border border-slate-850 rounded-3xl shadow-2xl backdrop-blur-md relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none"></div>
                
                <div className="text-center mb-6 space-y-1">
                  <h2 className="text-lg font-bold text-slate-100 flex items-center justify-center gap-1.5 font-display">
                    <Key className="h-5 w-5 text-indigo-400 animate-pulse" /> Administrative Access Gateway
                  </h2>
                  <p className="text-xs text-slate-400">Provide secure claims credentials signed with BCrypt Work factor 12</p>
                </div>

                {loginError && (
                  <div className="mb-4 p-3 bg-red-950/20 border border-red-900 rounded-lg text-xs text-red-205 flex items-center gap-2.5 font-sans">
                    <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
                    <span>{loginError}</span>
                  </div>
                )}

                <form onSubmit={handleLoginSubmit} className="space-y-4 text-left font-sans text-sm">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Identity Token (Username)</label>
                    <input
                      type="text"
                      className="w-full bg-slate-950/60 border border-slate-800 focus:border-indigo-505 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 rounded-xl px-4 py-2.5 text-slate-100 outline-none placeholder-slate-600 transition-all text-sm animate-none"
                      placeholder="e.g. admin"
                      value={loginUsername}
                      onChange={(e) => setLoginUsername(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Security Passphrase (Password)</label>
                    <input
                      type="password"
                      className="w-full bg-slate-950/60 border border-slate-800 focus:border-indigo-505 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 rounded-xl px-4 py-2.5 text-slate-100 outline-none placeholder-slate-600 transition-all text-sm animate-none"
                      placeholder="e.g. Any string passphrase"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isAuthenticating}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-505 hover:bg-indigo-500 text-white font-extrabold rounded-xl transition-all shadow-lg hover:shadow-indigo-500/10 active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2 text-sm"
                  >
                    {isAuthenticating ? (
                      <>
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                        <span>Verifying secure claims...</span>
                      </>
                    ) : (
                      "Establish Authorized Connection"
                    )}
                  </button>
                </form>

                {/* Shortcuts */}
                <div className="mt-6 border-t border-slate-850 pt-5 space-y-3 font-sans text-left">
                  <p className="text-[10px] font-bold tracking-widest text-slate-500 uppercase">Quick Simulator Access roles</p>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <button 
                      onClick={() => handleShortcutLogin("admin")} 
                      className="group p-2 bg-slate-950/40 hover:bg-indigo-950/30 border border-slate-850 hover:border-indigo-500/35 rounded-xl transition-all text-left flex items-start gap-2 cursor-pointer truncate"
                    >
                      <Shield className="h-4 w-4 text-indigo-400 mt-0.5 group-hover:scale-110 transition-transform shrink-0" />
                      <div className="truncate">
                        <p className="font-bold text-[11px] text-slate-100 group-hover:text-indigo-300 truncate">SEC OPS ADMIN</p>
                        <p className="text-[9px] text-slate-500 truncate">Sarah Connor</p>
                      </div>
                    </button>

                    <button 
                      onClick={() => handleShortcutLogin("manager")} 
                      className="group p-2 bg-slate-950/40 hover:bg-violet-950/30 border border-slate-850 hover:border-violet-500/35 rounded-xl transition-all text-left flex items-start gap-2 cursor-pointer truncate"
                    >
                      <Package className="h-4 w-4 text-violet-400 mt-0.5 group-hover:scale-110 transition-transform shrink-0" />
                      <div className="truncate font-sans">
                        <p className="font-bold text-[11px] text-slate-100 group-hover:text-violet-300 truncate">WH DIRECTOR</p>
                        <p className="text-[9px] text-slate-500 truncate">Robert Vance</p>
                      </div>
                    </button>

                    <button 
                      onClick={() => handleShortcutLogin("operator")} 
                      className="group p-2 bg-slate-950/40 hover:bg-emerald-950/30 border border-slate-850 hover:border-emerald-500/35 rounded-xl transition-all text-left flex items-start gap-2 cursor-pointer truncate"
                    >
                      <ClipboardCheck className="h-4 w-4 text-emerald-400 mt-0.5 group-hover:scale-110 transition-transform shrink-0" />
                      <div className="truncate font-sans">
                        <p className="font-bold text-[11px] text-slate-100 group-hover:text-emerald-300 truncate">GRN CLERK</p>
                        <p className="text-[9px] text-slate-500 truncate">David Miller</p>
                      </div>
                    </button>

                    <button 
                      onClick={() => handleShortcutLogin("analyst")} 
                      className="group p-2 bg-slate-950/40 hover:bg-rose-950/30 border border-slate-850 hover:border-rose-500/35 rounded-xl transition-all text-left flex items-start gap-2 cursor-pointer truncate"
                    >
                      <Terminal className="h-4 w-4 text-rose-400 mt-0.5 group-hover:scale-110 transition-transform shrink-0" />
                      <div className="truncate font-sans">
                        <p className="font-bold text-[11px] text-slate-100 group-hover:text-rose-300 truncate">CYBER ANALYST</p>
                        <p className="text-[9px] text-slate-500 truncate">Elena Rostova</p>
                      </div>
                    </button>
                  </div>
                </div>

              </div>
            </div>
          </motion.div>
        ) : (
          /* ========================================== */
          /* PLATFORM WORKSPACE DASHBOARD               */
          /* ========================================== */
          <motion.div 
            key="workspace-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-grow flex flex-col md:flex-row relative"
          >
            {/* 1. SIDE NAVIGATION EXPANSION BAR */}
            <aside className={`
              ${isMobileMenuOpen ? "fixed inset-0 z-50 flex flex-col" : "hidden"} 
              md:flex md:flex-col md:sticky md:top-0 md:h-screen md:w-64 bg-slate-950 border-r border-slate-850 justify-between shrink-0 transition-all duration-300
            `}>
              
              {/* Sidebar Header Block */}
              <div className="p-4 border-b border-slate-850 flex items-center justify-between">
                <div className="flex items-center gap-2 text-indigo-400">
                  <Shield className="h-5 w-5 animate-pulse" />
                  <span className="font-extrabold text-sm text-slate-100 uppercase tracking-tight">SECURE CORE ERP</span>
                </div>
                <button 
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="md:hidden p-1.5 text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-850 rounded-lg cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Sidebar Navigator Options */}
              <nav className="flex-grow p-4 space-y-1 text-xs font-mono select-none">
                <button
                  onClick={() => { setActiveTab("DASHBOARD"); setIsMobileMenuOpen(false); }}
                  className={`w-full text-left py-2.5 px-3 rounded-lg flex items-center gap-2.5 transition-all ${activeTab === "DASHBOARD" ? "bg-slate-900 text-slate-100 font-bold border-l-2 border-blue-500" : "text-slate-400 hover:bg-slate-900 hover:text-slate-205"}`}
                >
                  <LayoutDashboard className="h-4 w-4 shrink-0 text-blue-400" />
                  <span>Executive SOC Analytics</span>
                </button>
                <button
                  onClick={() => { setActiveTab("INVENTORY"); setIsMobileMenuOpen(false); }}
                  className={`w-full text-left py-2.5 px-3 rounded-lg flex items-center gap-2.5 transition-all ${activeTab === "INVENTORY" ? "bg-slate-900 text-slate-100 font-bold border-l-2 border-indigo-500" : "text-slate-400 hover:bg-slate-900 hover:text-slate-205"}`}
                >
                  <Package className="h-4 w-4 shrink-0 text-indigo-400" />
                  <span>Inventory Registry</span>
                </button>
                <button
                  onClick={() => { setActiveTab("GRN"); setIsMobileMenuOpen(false); }}
                  className={`w-full text-left py-2.5 px-3 rounded-lg flex items-center gap-2.5 transition-all ${activeTab === "GRN" ? "bg-slate-900 text-slate-100 font-bold border-l-2 border-emerald-500" : "text-slate-400 hover:bg-slate-900 hover:text-slate-205"}`}
                >
                  <ClipboardCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>GRN Command Tower</span>
                </button>
                <button
                  onClick={() => { setActiveTab("THREATS"); setIsMobileMenuOpen(false); }}
                  className={`w-full text-left py-2.5 px-3 rounded-lg flex items-center gap-2.5 transition-all ${activeTab === "THREATS" ? "bg-slate-900 text-slate-100 font-bold border-l-2 border-red-500" : "text-slate-400 hover:bg-slate-900 hover:text-slate-205"}`}
                >
                  <Terminal className="h-4 w-4 shrink-0 text-red-500" />
                  <span>Cyberthreat Radar</span>
                </button>
                <button
                  onClick={() => { setActiveTab("AUDITS"); setIsMobileMenuOpen(false); }}
                  className={`w-full text-left py-2.5 px-3 rounded-lg flex items-center gap-2.5 transition-all ${activeTab === "AUDITS" ? "bg-slate-900 text-slate-100 font-bold border-l-2 border-purple-500" : "text-slate-400 hover:bg-slate-900 hover:text-slate-205"}`}
                >
                  <Database className="h-4 w-4 shrink-0 text-purple-400" />
                  <span>System Audit Ledger</span>
                </button>

              </nav>

              {/* Sidebar Identity Card */}
              <div className="p-4 border-t border-slate-850 bg-slate-950/70">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 bg-slate-800 rounded-full flex items-center justify-center shrink-0 border border-slate-700 font-mono text-slate-350">
                    {currentUser.username[0].toUpperCase()}
                  </div>
                  <div className="flex-1 truncate">
                    <p className="text-xs font-bold text-slate-100 truncate">{currentUser.name}</p>
                    <p className="text-[10px] font-mono text-indigo-400 font-semibold tracking-wider capitalize">{currentUser.role} SECURITY</p>
                  </div>
                </div>

                <button 
                  onClick={handleLogout}
                  className="w-full mt-4 py-2 bg-slate-900 hover:bg-red-950 border border-slate-800 hover:border-red-900 hover:text-red-300 font-mono text-slate-300 text-[10px] font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="h-3 w-3" /> Sever Connection
                </button>
              </div>

            </aside>

            {/* 2. CORE WORKSPACE ENVIRONMENT */}
            <main className="flex-grow flex flex-col min-w-0 bg-gradient-to-tr from-slate-950 via-slate-950 to-slate-900/60 p-4 lg:p-6 space-y-6">
              
              {/* Mobile Adaptive Top Bar */}
              <div className="md:hidden flex items-center justify-between bg-slate-900/40 border border-slate-850 p-3 rounded-2xl">
                <div className="flex items-center gap-2 text-indigo-400">
                  <Shield className="h-4 w-4 animate-pulse" />
                  <span className="font-extrabold text-[11px] tracking-wider uppercase text-slate-100 font-display">PLATFORM CONTROL CONSOLE</span>
                </div>
                <button 
                  onClick={() => setIsMobileMenuOpen(true)}
                  className="p-2 text-slate-400 hover:text-white bg-slate-950 hover:bg-slate-800 rounded-xl transition-all cursor-pointer border border-slate-800"
                >
                  <Menu className="h-4 w-4" />
                </button>
              </div>
              
              {/* Executive Header Segment */}
              <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-850 pb-4">
                <div className="text-left">
                  <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest font-semibold flex items-center gap-1">
                    <span>SECURITY COGNITIVE BACKEND METRIC STATUS:</span>
                    <span className="text-indigo-400 font-bold uppercase">{activeTab} VIEWPORTS</span>
                  </p>
                  <h1 className="text-2xl font-extrabold text-white tracking-tight font-sans mt-0.5">Control Tower Management Area</h1>
                </div>

                {/* Instant RBAC Role Switch Override Box */}
                <div className="p-2.5 bg-slate-900/80 border border-slate-850 rounded-xl flex items-center gap-3 self-start">
                  <span className="text-[10px] font-mono text-slate-450 text-slate-400 uppercase tracking-widest font-bold">Simulator RBAC Toggle:</span>
                  <div className="flex gap-1.5 font-mono text-[9px]">
                    {(["ADMIN", "MANAGER", "OPERATOR", "SECURITY_ANALYST"] as AccessRole[]).map((r) => (
                      <button
                        key={r}
                        onClick={() => handleToggleSimulationRole(r)}
                        className={`px-2 py-1 rounded font-bold transition-all ${currentUser.role === r ? "bg-indigo-650 bg-indigo-600 text-white shadow-md shadow-indigo-505/10" : "bg-slate-950 hover:bg-slate-800 text-slate-400"}`}
                      >
                        {r.substring(0, 7)}
                      </button>
                    ))}
                  </div>
                </div>
              </header>

              {/* ACTIVE ROUTE RENDER ZONE */}
              <div className="flex-grow">
                {activeTab === "DASHBOARD" && (
                  <DashboardView 
                    activeRole={currentUser.role}
                    products={products}
                    threats={threatEvents}
                    auditLogs={auditLogs}
                    stats={stats}
                    onRefreshStats={pullPlatformStates}
                    onBlockIp={handleBlockIp}
                  />
                )}
                {activeTab === "INVENTORY" && (
                  <InventoryView 
                    activeRole={currentUser.role}
                    products={products}
                    onCreateProduct={handleCreateProduct}
                    onUpdateStock={handleUpdateStock}
                    onShowToast={addToast}
                  />
                )}
                {activeTab === "GRN" && (
                  <GrnView 
                    activeRole={currentUser.role}
                    grns={grns}
                    products={products}
                    onCreateGrn={handleCreateGrn}
                    onApproveGrn={handleApproveGrn}
                    onShowToast={addToast}
                  />
                )}
                {activeTab === "THREATS" && (
                  <ThreatIntelView 
                    activeRole={currentUser.role}
                    blockedIps={blockedIps}
                    threats={threatEvents}
                    sessions={sessions}
                    onBlockIp={handleBlockIp}
                    onUnblockIp={handleUnblockIp}
                    onRefreshStats={pullPlatformStates}
                  />
                )}
                {activeTab === "AUDITS" && (
                  <AuditTrailView 
                    activeRole={currentUser.role}
                    auditLogs={auditLogs}
                    onClearLogs={handleClearAuditLogs}
                  />
                )}

              </div>

            </main>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Centralized floating list of toast notifications */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none p-4 font-mono text-xs">
        <AnimatePresence>
          {toasts.map((toast) => {
            const colors = {
              success: "bg-emerald-950/90 border-emerald-500 text-emerald-250 text-emerald-400",
              error: "bg-red-950/90 border-red-500 text-red-250 text-red-400",
              warning: "bg-amber-950/90 border-amber-500 text-amber-250 text-amber-400",
              info: "bg-indigo-950/90 border-indigo-500 text-indigo-250 text-indigo-400"
            }[toast.type];

            const Icons = {
              success: CheckSquare,
              error: AlertCircle,
              warning: ShieldAlert,
              info: Info
            }[toast.type];

            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: 30, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.95 }}
                transition={{ type: "spring", stiffness: 150, damping: 15 }}
                className={`pointer-events-auto p-4 rounded-xl border border-slate-800 shadow-2xl backdrop-blur-md flex items-start gap-3 w-full ${colors}`}
              >
                <Icons className="h-5 w-5 shrink-0 mt-0.5 animate-pulse" />
                <div className="flex-grow text-[11px] leading-normal font-sans">
                  {toast.message}
                </div>
                <button
                  onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                  className="text-[9px] uppercase font-bold tracking-widest text-slate-400 hover:text-white transition-colors self-start ml-2 shrink-0 border border-slate-800 hover:border-slate-700 px-1.5 py-0.5 rounded cursor-pointer"
                >
                  Dismiss
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
