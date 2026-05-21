export type AccessRole = "ADMIN" | "MANAGER" | "OPERATOR" | "SECURITY_ANALYST";

export interface User {
  id: number;
  username: string;
  role: AccessRole;
  name: string;
}

export interface Session {
  id: string;
  username: string;
  ip: string;
  device: string;
  location: string;
  activeSince: string;
}

export interface BlockedIp {
  ip: string;
  reason: string;
  blockedAt: string;
  attemptsCount: number;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
}

export interface AuditLog {
  id: string;
  timestamp: string;
  username: string;
  ip: string;
  module: "AUTH" | "ERP" | "CYBER" | "SYSTEM";
  action: string;
  detail: string;
  severity: "INFO" | "WARN" | "HIGH" | "CRITICAL";
}

export interface ThreatEvent {
  id: string;
  timestamp: string;
  sourceIp: string;
  targetPort: number;
  attackType: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  status: "BLOCKED" | "MONITORED" | "ACTIVE" | "RESOLVED";
  attempts: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  warehouse: string;
  qty: number;
  threshold: number;
  price: number;
  unit: string;
}

export interface GrnItem {
  sku: string;
  name: string;
  qtyReceived: number;
  qtyOrdered: number;
  unitPrice: number;
  accepted: boolean;
}

export interface Grn {
  id: string;
  poReference: string;
  vendorName: string;
  invoiceNumber: string;
  receivedDate: string;
  receivedBy: string;
  items: GrnItem[];
  totalAmount: number;
  status: "APPROVED" | "PENDING_APPROVAL" | "REJECTED";
  qualityAuditPassed: boolean;
  inspectorName: string;
  comments: string;
}

export interface SecurityStats {
  avgThreatIndex: number;
  blockedCount: number;
  activeThreats: number;
  auditLogsCount: number;
  threatDistribution: {
    critical: number;
    high: number;
    medium: number;
  };
}

export interface Toast {
  id: string;
  message: string;
  type: "success" | "error" | "info" | "warning";
}

