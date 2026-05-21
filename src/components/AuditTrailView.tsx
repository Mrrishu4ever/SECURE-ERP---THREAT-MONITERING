import React, { useState } from "react";
import { AuditLog, AccessRole } from "../types";
import { Database, Search, RefreshCw, Trash2, Filter, AlertTriangle, CheckCircle } from "lucide-react";

interface AuditProps {
  activeRole: AccessRole;
  auditLogs: AuditLog[];
  onClearLogs: () => void;
}

export default function AuditTrailView({
  activeRole,
  auditLogs,
  onClearLogs
}: AuditProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [moduleFilter, setModuleFilter] = useState("ALL");
  const [severityFilter, setSeverityFilter] = useState("ALL");

  const isAnomalous = activeRole === "ADMIN" || activeRole === "SECURITY_ANALYST";

  // Filter audit logs
  const filteredLogs = auditLogs.filter(log => {
    const matchesSearch = log.detail.toLowerCase().includes(searchTerm.toLowerCase()) || 
                   log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
                   log.username.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesModule = moduleFilter === "ALL" || log.module === moduleFilter;
    const matchesSeverity = severityFilter === "ALL" || log.severity === severityFilter;
    return matchesSearch && matchesModule && matchesSeverity;
  });

  return (
    <div className="space-y-6" id="audit-trail-tab-content">
      {/* Title with Trigger */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Database className="h-5 w-5 text-purple-400" />
            Central Cryptographic Audit Ledger
          </h2>
          <p className="text-xs text-slate-400">Non-repudiATION history tracking all user sign-ons, inventory adjustments, and SOC threats</p>
        </div>

        {isAnomalous && (
          <button
            onClick={() => {
              if (window.confirm("Archive database logs and flush current session index? (Immediate DLT trigger will apply)")) {
                onClearLogs();
              }
            }}
            className="flex items-center gap-2 px-3 py-2 bg-red-950/80 hover:bg-red-900/90 text-red-200 border border-red-800 rounded-lg text-xs font-mono font-bold transition-all hover:text-white"
          >
            <Trash2 className="h-3.5 w-3.5" /> Archive & Flush Trail
          </button>
        )}
      </div>

      {/* Audit Filters Bar */}
      <div className="p-4 bg-slate-950/80 border border-slate-850 rounded-xl grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 shadow-md font-mono text-xs">
        {/* Search Field */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-slate-500" />
          </span>
          <input
            type="text"
            className="w-full bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-lg text-xs text-slate-100 pl-9 pr-3 py-2.5 outline-none placeholder:text-slate-650"
            placeholder="Search Log Detail / Action..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Module Categorization */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Filter className="h-3.5 w-3.5 text-slate-500" />
          </span>
          <select
            className="w-full bg-slate-900 border border-slate-800 text-xs text-slate-400 pl-9 pr-3 py-2.5 rounded-lg outline-none cursor-pointer"
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
          >
            <option value="ALL">All Modules</option>
            <option value="AUTH">Authentication (AUTH)</option>
            <option value="ERP">Warehouse Core (ERP)</option>
            <option value="CYBER">Syslog Cyber (CYBER)</option>
            <option value="SYSTEM">Orchestrator (SYSTEM)</option>
          </select>
        </div>

        {/* Severity selection */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <AlertTriangle className="h-3.5 w-3.5 text-slate-500" />
          </span>
          <select
            className="w-full bg-slate-900 border border-slate-800 text-xs text-slate-400 pl-9 pr-3 py-2.5 rounded-lg outline-none cursor-pointer"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
          >
            <option value="ALL">All Severities</option>
            <option value="INFO">INFORMATION (INFO)</option>
            <option value="WARN">WARNING (WARN)</option>
            <option value="HIGH">HIGH (HIGH)</option>
            <option value="CRITICAL">CRITICAL (CRITICAL)</option>
          </select>
        </div>

        {/* Audit metrics */}
        <div className="bg-slate-900/60 border border-slate-850 px-3 py-2 rounded-lg flex items-center justify-between text-slate-400">
          <span>Signals Counted:</span>
          <span className="font-bold text-slate-100">{filteredLogs.length}</span>
        </div>
      </div>

      {/* Main ledger Table */}
      <div className="bg-slate-950/80 border border-slate-850 rounded-2xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900/60 border-b border-slate-850 text-[10px] text-slate-500 font-mono uppercase tracking-wider">
                <th className="p-3 w-40">UTC Timestamp</th>
                <th className="p-3">Source Node IP</th>
                <th className="p-3">Compliance Module</th>
                <th className="p-3">Assigned Action</th>
                <th className="p-3">Audit Details Summary</th>
                <th className="p-3 text-center">Severity</th>
                <th className="p-3">Credential Identity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-850 font-mono text-[11px]">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-slate-550 italic text-slate-500">
                    Query empty: No audit trails matched specified parameters.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const urgent = log.severity === "CRITICAL" || log.severity === "HIGH";
                  return (
                    <tr 
                      key={log.id} 
                      className={`hover:bg-slate-900/30 transition-all ${urgent ? "bg-red-500/[0.01]" : ""}`}
                    >
                      <td className="p-3 text-slate-400 font-light text-[10px]">
                        <div>{new Date(log.timestamp).toLocaleDateString()}</div>
                        <div className="text-[9px] text-slate-500">{new Date(log.timestamp).toLocaleTimeString()}</div>
                      </td>
                      <td className="p-3 text-slate-200 uppercase">{log.ip}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                          log.module === "CYBER" ? "bg-red-500/10 text-red-400 border border-red-500/10" :
                          log.module === "AUTH" ? "bg-amber-500/10 text-amber-400 border border-amber-500/10" :
                          log.module === "ERP" ? "bg-blue-500/10 text-blue-400 border border-blue-500/10" :
                          "bg-slate-800 text-slate-400"
                        }`}>
                          {log.module}
                        </span>
                      </td>
                      <td className="p-3 font-semibold text-slate-300 text-[10px] uppercase max-w-xs truncate" title={log.action}>
                        {log.action}
                      </td>
                      <td className="p-3 text-slate-100 font-sans font-medium text-xs max-w-sm whitespace-normal text-left sm:max-w-md">
                        {log.detail}
                      </td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold tracking-tight border ${
                          log.severity === "CRITICAL" ? "bg-red-500/20 text-red-500 border-red-500/30" :
                          log.severity === "HIGH" ? "bg-orange-500/20 text-orange-400 border-orange-500/30" :
                          log.severity === "WARN" ? "bg-amber-500/20 text-amber-500 border-amber-500/30" :
                          "bg-slate-900 text-slate-400 border-slate-800"
                        }`}>
                          {log.severity}
                        </span>
                      </td>
                      <td className="p-3 text-slate-400 font-sans font-semibold">
                        {log.username}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
