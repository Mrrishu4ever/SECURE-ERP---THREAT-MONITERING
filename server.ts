import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

// Initialize Express
const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with telemetry header
const getGeminiClient = (): GoogleGenAI | null => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    console.warn("GEMINI_API_KEY environment variable is not configured or contains placeholder.");
    return null;
  }
  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// ============================================================================
// SYSTEM MOCK DATA & PERSISTENT STATE
// ============================================================================

// Simulated User Database
const users = [
  { id: 1, username: "admin", role: "ADMIN", name: "Sarah Connor (Chief SecOps)" },
  { id: 2, username: "manager", role: "MANAGER", name: "Robert Vance (Warehouse Director)" },
  { id: 3, username: "operator", role: "OPERATOR", name: "David Miller (GRN Clerk)" },
  { id: 4, username: "analyst", role: "SECURITY_ANALYST", name: "Elena Rostova (L2 Analyst)" }
];

// Active sessions for monitoring
let activeSessions = [
  { id: "SESS_001", username: "admin", ip: "10.120.45.12", device: "Chrome / Linux x86_64", location: "Detroit HQ - SecOps Room", activeSince: new Date(Date.now() - 3600000 * 3).toISOString() },
  { id: "SESS_002", username: "operator", ip: "192.168.22.41", device: "SAP Terminal client v6", location: "Warehouse A - Receiving Dock", activeSince: new Date(Date.now() - 3600000 * 1).toISOString() }
];

// Blocked IP Registry
let blockedIps = [
  { ip: "185.220.101.44", reason: "Repeated SSH brute force detected on ERP core port 22", blockedAt: new Date(Date.now() - 12 * 3600000).toISOString(), attemptsCount: 42, severity: "CRITICAL" },
  { ip: "45.143.203.11", reason: "Automated API fuzzing attempt on /api/v1/auth/register", blockedAt: new Date(Date.now() - 4 * 3600000).toISOString(), attemptsCount: 108, severity: "HIGH" },
  { ip: "203.0.113.88", reason: "SQL injection payload detected in GRN search parameters", blockedAt: new Date(Date.now() - 1 * 3600000).toISOString(), attemptsCount: 14, severity: "HIGH" }
];

// Reusable Audit Logger
let auditLogs = [
  { id: "AUD_001", timestamp: new Date(Date.now() - 14 * 3600000).toISOString(), username: "admin", ip: "10.120.45.12", module: "AUTH", action: "USER_LOGIN_SUCCESS", detail: "Successful login for Sarah Connor (ADMIN)", severity: "INFO" },
  { id: "AUD_002", timestamp: new Date(Date.now() - 12 * 3600000).toISOString(), username: "SYSTEM", ip: "127.0.0.1", module: "CYBER", action: "FIREWALL_IP_BLOCKED", detail: "Blocked IP 185.220.101.44 - High Threat SSH attempt", severity: "WARN" },
  { id: "AUD_003", timestamp: new Date(Date.now() - 10 * 3600000).toISOString(), username: "operator", ip: "192.168.22.41", module: "ERP", action: "PRODUCT_STOCKS_QUERY", detail: "Retrieved inventory status for warehouse sector GRID-B", severity: "INFO" },
  { id: "AUD_004", timestamp: new Date(Date.now() - 8 * 3600000).toISOString(), username: "manager", ip: "10.120.45.14", module: "ERP", action: "GRN_APPROVED", detail: "Approved Goods Receipt Note GRN-2026-042 (Total $128,450.00)", severity: "INFO" },
  { id: "AUD_005", timestamp: new Date(Date.now() - 6 * 3600000).toISOString(), username: "SYSTEM", ip: "127.0.0.1", module: "CYBER", action: "BRUTE_FORCE_DETECTED", detail: "Multiple failed login attempts from IP 45.143.203.11", severity: "HIGH" },
  { id: "AUD_006", timestamp: new Date(Date.now() - 4 * 3600000).toISOString(), username: "SYSTEM", ip: "127.0.0.1", module: "CYBER", action: "ANOMALOUS_API_ACCESS", detail: "Unauthenticated request to admin routing from IP 203.0.113.88", severity: "HIGH" }
];

// Threat Monitoring Events
let threatEvents = [
  { id: "THR_101", timestamp: new Date(Date.now() - 800000).toISOString(), sourceIp: "185.220.101.44", targetPort: 22, attackType: "SSH Brute-Force", severity: "HIGH", status: "BLOCKED", attempts: 42 },
  { id: "THR_102", timestamp: new Date(Date.now() - 600000).toISOString(), sourceIp: "45.143.203.11", targetPort: 443, attackType: "Credential Stuffing", severity: "CRITICAL", status: "BLOCKED", attempts: 108 },
  { id: "THR_103", timestamp: new Date(Date.now() - 400000).toISOString(), sourceIp: "203.0.113.88", targetPort: 443, attackType: "SQL Injection Probe", severity: "HIGH", status: "BLOCKED", attempts: 14 },
  { id: "THR_104", timestamp: new Date(Date.now() - 120000).toISOString(), sourceIp: "198.51.100.19", targetPort: 8080, attackType: "Unauthorized Role Escalation Attempt", severity: "MEDIUM", status: "MONITORED", attempts: 3 },
  { id: "THR_105", timestamp: new Date(Date.now() - 45000).toISOString(), sourceIp: "103.54.22.91", targetPort: 443, attackType: "Rapid Session Hijacking Signature", severity: "MEDIUM", status: "ACTIVE", attempts: 5 }
];

// Products Registry
let products = [
  { id: "PRD_001", sku: "ERP-CH-SEC22", name: "Optic Core Transceiver V2", category: "Core Electronics", warehouse: "Vault Alpha", qty: 240, threshold: 50, price: 1250, unit: "PCS" },
  { id: "PRD_002", sku: "ERP-DSK-MIR10", name: "High-Density SAS Mirror Drive", category: "Storage Hardware", warehouse: "Vault Alpha", qty: 15, threshold: 30, price: 4200, unit: "PCS" },
  { id: "PRD_003", sku: "ERP-PMP-HYD44", name: "High-Pressure Hydraulic Valve", category: "Heavy Machinery", warehouse: "Sector B - Heavy", qty: 140, threshold: 40, price: 320, unit: "UNITS" },
  { id: "PRD_004", sku: "ERP-THM-EX099", name: "Cryo Thermal Exchange Module", category: "Cold Storage", warehouse: "Cold Zone 3", qty: 45, threshold: 20, price: 8900, unit: "PCS" },
  { id: "PRD_005", sku: "ERP-CHM-QR88", name: "Synthetic Resin Catalyst Liquid", category: "Hazardous Materials", warehouse: "Quarantine Zone", qty: 8, threshold: 15, price: 1500, unit: "LITERS" },
  { id: "PRD_006", sku: "ERP-CAB-FIB05", name: "Armored Core Fiber Cable 500m", category: "Cables/Pipes", warehouse: "Sector C - Raw", qty: 89, threshold: 12, price: 1050, unit: "REELS" }
];

// Goods Receipt Notes (GRN)
let grns = [
  {
    id: "GRN-2026-001",
    poReference: "PO-30122",
    vendorName: "Quantum Core Technologies Inc.",
    invoiceNumber: "INV-990812-A",
    receivedDate: "2026-05-10T14:30:00Z",
    receivedBy: "operator",
    items: [
      { sku: "ERP-CH-SEC22", name: "Optic Core Transceiver V2", qtyReceived: 50, qtyOrdered: 50, unitPrice: 1250, accepted: true }
    ],
    totalAmount: 62500,
    status: "APPROVED",
    qualityAuditPassed: true,
    inspectorName: "Sarah Connor",
    comments: "All structural modules clean and verified. Standard intake cycle."
  },
  {
    id: "GRN-2026-002",
    poReference: "PO-30123",
    vendorName: "Siberian Cooling Systems",
    invoiceNumber: "SCS-441-2026",
    receivedDate: "2026-05-18T09:12:00Z",
    receivedBy: "operator",
    items: [
      { sku: "ERP-THM-EX099", name: "Cryo Thermal Exchange Module", qtyReceived: 5, qtyOrdered: 5, unitPrice: 8900, accepted: true }
    ],
    totalAmount: 44500,
    status: "PENDING_APPROVAL",
    qualityAuditPassed: true,
    inspectorName: "Robert Vance",
    comments: "Seals pristine. Undergoing cold chamber stabilization testing."
  }
];

// Active client listening sockets for Server-Sent Events
let clients: any[] = [];

// Helper function to broadcast live audit and threat alerts to active frontends
const broadcastSystemEvent = (type: string, data: any) => {
  clients.forEach(client => {
    client.res.write(`data: ${JSON.stringify({ type, data })}\n\n`);
  });
};

// Auto Event Simulator to mimic authentic Splunk / SOC live operations
setInterval(() => {
  // Random fail logic triggers brute force mock
  const ips = ["194.135.2.8", "77.247.110.12", "116.89.20.144", "223.130.40.10"];
  const selectedIp = ips[Math.floor(Math.random() * ips.length)];
  const isAttack = Math.random() > 0.6;

  if (isAttack) {
    const isBruteForce = Math.random() > 0.4;
    if (isBruteForce) {
      // Find or create Threat
      let existing = threatEvents.find(t => t.sourceIp === selectedIp);
      if (existing) {
        existing.attempts += Math.floor(Math.random() * 5) + 1;
        existing.timestamp = new Date().toISOString();
        if (existing.attempts > 15 && existing.status === "MONITORED") {
          existing.status = "ACTIVE";
          existing.severity = "HIGH";
        }
        broadcastSystemEvent("THREAT_UPDATE", existing);
      } else {
        const newThreat = {
          id: `THR_${Math.floor(100 + Math.random() * 900)}`,
          timestamp: new Date().toISOString(),
          sourceIp: selectedIp,
          targetPort: 443,
          attackType: "API Rate-Limit Overflow Probe",
          severity: "MEDIUM",
          status: "MONITORED",
          attempts: 1
        };
        threatEvents.unshift(newThreat);
        if (threatEvents.length > 50) threatEvents.pop();
        
        // Add audit trail object
        const newAudit = {
          id: `AUD_${Math.floor(1000 + Math.random() * 9000)}`,
          timestamp: new Date().toISOString(),
          username: "SYSTEM",
          ip: selectedIp,
          module: "CYBER",
          action: "REPEATED_API_OVERFLOW_WARNING",
          detail: `API threshold warn threshold reached for IP ${selectedIp}`,
          severity: "WARN"
        };
        auditLogs.unshift(newAudit);
        if (auditLogs.length > 100) auditLogs.pop();

        broadcastSystemEvent("THREAT_NEW", newThreat);
        broadcastSystemEvent("AUDIT_NEW", newAudit);
      }
    }
  }
}, 10000); // Pulse every 10 seconds to mimic real Security Ops feed

// ============================================================================
// API ENDPOINTS
// ============================================================================

// Server-Sent Events Endpoint for real-time cyber status broadcasts
app.get("/api/security-feed", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const clientId = Date.now();
  const newClient = { id: clientId, res };
  clients.push(newClient);

  // Send initial load acknowledgement
  res.write(`data: ${JSON.stringify({ type: "INIT", message: "Connected to SOC event pipeline" })}\n\n`);

  req.on("close", () => {
    clients = clients.filter(c => c.id !== clientId);
  });
});

// Auth / Login Session Simulation
app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ error: "Missing identity credentials" });
  }

  // Simulate threat event on fake passwords if repeatedly failing
  if (password === "FAIL_MOCK") {
    const failedIp = req.ip || "192.168.1.100";
    const newAudit = {
      id: `AUD_${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: new Date().toISOString(),
      username: username,
      ip: failedIp,
      module: "AUTH",
      action: "USER_LOGIN_FAILED",
      detail: `Unsuccessful credentials supplied for node: ${username}`,
      severity: "WARN"
    };
    auditLogs.unshift(newAudit);
    broadcastSystemEvent("AUDIT_NEW", newAudit);
    return res.status(401).json({ error: "Access Denied: Invalid credentials provided." });
  }

  const foundUser = users.find(u => u.username.toLowerCase() === username.toLowerCase());
  if (!foundUser) {
    return res.status(404).json({ error: "Access Denied: No security record matching user id." });
  }

  // Push audit success
  const successIp = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "127.0.0.1";
  const clientIp = typeof successIp === "string" ? successIp.split(",")[0].trim() : "127.0.0.1";

  const newAudit = {
    id: `AUD_${Math.floor(1000 + Math.random() * 9000)}`,
    timestamp: new Date().toISOString(),
    username: foundUser.username,
    ip: clientIp,
    module: "AUTH",
    action: "USER_LOGIN_SUCCESS",
    detail: `Successful session init for entity ${foundUser.name} [Role: ${foundUser.role}]`,
    severity: "INFO"
  };
  auditLogs.unshift(newAudit);
  broadcastSystemEvent("AUDIT_NEW", newAudit);

  // Set active session
  const newSessionIds = `SESS_${Math.floor(100 + Math.random() * 900)}`;
  activeSessions.unshift({
    id: newSessionIds,
    username: foundUser.username,
    ip: clientIp,
    device: req.headers["user-agent"] || "Mozilla Web Client",
    location: "Remote VPN Ingress",
    activeSince: new Date().toISOString()
  });

  // Simple token mock representing a Spring Boot secure JWT signature
  const fakeToken = `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.${Buffer.from(JSON.stringify(foundUser)).toString("base64")}.SIMULATED_SIGNATURE_KEY`;

  res.json({
    token: fakeToken,
    user: foundUser
  });
});

// Fetch Security Analytics & Metadata Summary
app.get("/api/security/stats", (req, res) => {
  const activeSeverityTotal = threatEvents.reduce((acc, t) => {
    if (t.status !== "BLOCKED") {
      acc += t.severity === "CRITICAL" ? 10 : t.severity === "HIGH" ? 7 : 4;
    }
    return acc;
  }, 0);

  res.json({
    avgThreatIndex: Math.min(100, Math.round(activeSeverityTotal + 35)),
    blockedCount: blockedIps.length,
    activeThreats: threatEvents.filter(t => t.status !== "BLOCKED").length,
    auditLogsCount: auditLogs.length,
    threatDistribution: {
      critical: threatEvents.filter(t => t.severity === "CRITICAL").length,
      high: threatEvents.filter(t => t.severity === "HIGH").length,
      medium: threatEvents.filter(t => t.severity === "MEDIUM").length,
    }
  });
});

// Retrieve audit entries
app.get("/api/audit-logs", (req, res) => {
  res.json(auditLogs);
});

// Clear audit logs / Security analyst wipe action
app.post("/api/audit-logs/clear", (req, res) => {
  const operator = req.body.operator || "SYSTEM";
  const newAudit = {
    id: `AUD_${Math.floor(1000 + Math.random() * 9000)}`,
    timestamp: new Date().toISOString(),
    username: operator,
    ip: "127.0.0.1",
    module: "CYBER",
    action: "AUDIT_TRAIL_FLUSH",
    detail: "Audit logs archived and current session memory truncated.",
    severity: "WARN"
  };
  auditLogs = [newAudit];
  broadcastSystemEvent("AUDIT_NEW", newAudit);
  res.json({ status: "success", logs: auditLogs });
});

// Block IP address
app.post("/api/security/block-ip", (req, res) => {
  const { ip, reason, severity } = req.body;
  if (!ip) return res.status(400).json({ error: "Missing IP address to quarantine" });

  const existingBlock = blockedIps.find(b => b.ip === ip);
  if (!existingBlock) {
    const blockItem = {
      ip,
      reason: reason || "Administrative security isolation request",
      blockedAt: new Date().toISOString(),
      attemptsCount: 1,
      severity: severity || "HIGH"
    };
    blockedIps.unshift(blockItem);

    // Update active threats
    threatEvents = threatEvents.map(t => t.sourceIp === ip ? { ...t, status: "BLOCKED" } : t);

    // Trigger Audit
    const auditRecord = {
      id: `AUD_${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: new Date().toISOString(),
      username: "admin",
      ip: "127.0.0.1",
      module: "CYBER",
      action: "MANUAL_IP_BLOCK",
      detail: `Operator quarantined IP node: ${ip} for: ${reason}`,
      severity: "WARN"
    };
    auditLogs.unshift(auditRecord);
    broadcastSystemEvent("AUDIT_NEW", auditRecord);
    broadcastSystemEvent("IP_BLOCKED", blockItem);
  }

  res.json({ status: "quarantined", list: blockedIps });
});

// Unblock IP address
app.post("/api/security/unblock-ip", (req, res) => {
  const { ip } = req.body;
  if (!ip) return res.status(400).json({ error: "Missing target IP address" });

  blockedIps = blockedIps.filter(b => b.ip !== ip);

  const auditRecord = {
    id: `AUD_${Math.floor(1000 + Math.random() * 9000)}`,
    timestamp: new Date().toISOString(),
    username: "admin",
    ip: "127.0.0.1",
    module: "CYBER",
    action: "IP_QUARANTINE_RELEASE",
    detail: `Administrative release executed for quarantined IP node: ${ip}`,
    severity: "INFO"
  };
  auditLogs.unshift(auditRecord);
  broadcastSystemEvent("AUDIT_NEW", auditRecord);

  // If there's an active threat with that IP, mark it resolved
  threatEvents = threatEvents.map(t => t.sourceIp === ip ? { ...t, status: "MONITORED" } : t);

  res.json({ status: "released", list: blockedIps });
});

// Fetch Blocked IPs list
app.get("/api/security/blocked-ips", (req, res) => {
  res.json(blockedIps);
});

// Fetch Threat events list
app.get("/api/security/threats", (req, res) => {
  res.json(threatEvents);
});

// Fetch active security sessions
app.get("/api/security/sessions", (req, res) => {
  res.json(activeSessions);
});

// Fetch Product inventory
app.get("/api/inventory/products", (req, res) => {
  res.json(products);
});

// Create/Update Product Stock manual replenishment
app.post("/api/inventory/stock-update", (req, res) => {
  const { sku, quantity, changeType } = req.body;
  const product = products.find(p => p.sku === sku);
  if (!product) {
    return res.status(404).json({ error: "Product node query empty with matches" });
  }

  if (changeType === "ADD") {
    product.qty += Number(quantity);
  } else {
    product.qty = Math.max(0, product.qty - Number(quantity));
  }

  const auditRecord = {
    id: `AUD_${Math.floor(1000 + Math.random() * 9000)}`,
    timestamp: new Date().toISOString(),
    username: "manager",
    ip: "10.120.45.14",
    module: "ERP",
    action: "INVENTORY_RECONCILIATION",
    detail: `Manual SKU Stock Adjust: ${product.name} (${sku}) updated by payload of ${quantity} units. Mode: ${changeType}`,
    severity: "INFO"
  };
  auditLogs.unshift(auditRecord);
  broadcastSystemEvent("AUDIT_NEW", auditRecord);

  res.json({ success: true, updatedProduct: product });
});

// Create/Register a New Product in inventory
app.post("/api/inventory/products", (req, res) => {
  const { name, sku, category, warehouse, qty, threshold, price, unit } = req.body;
  if (!name || !sku || !category) {
    return res.status(400).json({ error: "Missing required core SKU registration fields" });
  }

  const existingProduct = products.find(p => p.sku === sku);
  if (existingProduct) {
    return res.status(400).json({ error: `Product registered with same SKU: ${sku}` });
  }

  const newProduct = {
    id: `PRD_${Math.floor(100 + Math.random() * 900)}`,
    sku,
    name,
    category,
    warehouse: warehouse || "Central Shelf",
    qty: Number(qty) || 0,
    threshold: Number(threshold) || 10,
    price: Number(price) || 0,
    unit: unit || "PCS"
  };

  products.push(newProduct);

  const auditRecord = {
    id: `AUD_${Math.floor(1000 + Math.random() * 9000)}`,
    timestamp: new Date().toISOString(),
    username: "manager",
    ip: "10.120.45.14",
    module: "ERP",
    action: "SKU_REGISTRATION_CREATED",
    detail: `Registered new item: ${name} SKU: ${sku} inside: ${warehouse}`,
    severity: "INFO"
  };
  auditLogs.unshift(auditRecord);
  broadcastSystemEvent("AUDIT_NEW", auditRecord);

  res.json(products);
});

// Fetch GRNs
app.get("/api/grns", (req, res) => {
  res.json(grns);
});

// Process Goods Receipt Note (Create GRN from warehouse intake)
app.post("/api/grns/create", (req, res) => {
  const { poReference, vendorName, invoiceNumber, receivedBy, items, comments, qualityAuditPassed } = req.body;
  if (!poReference || !vendorName || !items || items.length === 0) {
    return res.status(400).json({ error: "Missing critical GRN fields to register" });
  }

  const newId = `GRN-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
  
  // Calculate total price
  let totalAmount = 0;
  items.forEach((item: any) => {
    totalAmount += (item.qtyReceived * item.unitPrice);
    
    // Automatically find matching product or create it, to link inventory!
    const product = products.find(p => p.sku === item.sku);
    if (product) {
      // If quality audit passes immediately, auto-add to stocks
      if (qualityAuditPassed) {
        product.qty += Number(item.qtyReceived);
      }
    } else {
      // Create product outline
      products.push({
        id: `PRD_${Math.floor(100 + Math.random() * 900)}`,
        sku: item.sku,
        name: item.name || "Awaiting Item Specification Update",
        category: "Pending Classification",
        warehouse: "Receiving Quarantine",
        qty: qualityAuditPassed ? Number(item.qtyReceived) : 0,
        threshold: 20,
        price: item.unitPrice,
        unit: "PCS"
      });
    }
  });

  const newGrn = {
    id: newId,
    poReference,
    vendorName,
    invoiceNumber: invoiceNumber || "MOCK-INV-AUTO",
    receivedDate: new Date().toISOString(),
    receivedBy: receivedBy || "operator",
    items,
    totalAmount,
    status: qualityAuditPassed ? "APPROVED" : "PENDING_APPROVAL",
    qualityAuditPassed: !!qualityAuditPassed,
    inspectorName: qualityAuditPassed ? "David Miller" : "Robert Vance (Awaiting verification)",
    comments: comments || "In-dock registration completed."
  };

  grns.unshift(newGrn);

  // Trigger Audit Item
  const auditRecord = {
    id: `AUD_${Math.floor(1000 + Math.random() * 9000)}`,
    timestamp: new Date().toISOString(),
    username: receivedBy || "operator",
    ip: "192.168.22.41",
    module: "ERP",
    action: "GRN_CREATED",
    detail: `Integrated GRN Node ${newId} (PO Ref: ${poReference}) from Vendor: ${vendorName}. Status: ${newGrn.status}`,
    severity: "INFO"
  };
  auditLogs.unshift(auditRecord);
  broadcastSystemEvent("AUDIT_NEW", auditRecord);

  // If Quality audit failed or is unverified, trigger anomaly alert in SecOps!
  if (!qualityAuditPassed) {
    const cyberAudit = {
      id: `AUD_${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: new Date().toISOString(),
      username: "SYSTEM",
      ip: "127.0.0.1",
      module: "CYBER",
      action: "QUARANTINE_WARNING_TRIGGERED",
      detail: `Warehouse alert: GRN ${newId} flag triggers quarantine holding. QA audit failure checklist pending.`,
      severity: "WARN"
    };
    auditLogs.unshift(cyberAudit);
    broadcastSystemEvent("AUDIT_NEW", cyberAudit);
  }

  res.json(newGrn);
});

// Update GRN Status (Approval process)
app.post("/api/grns/approve", (req, res) => {
  const { id, inspectorName, comments, action } = req.body;
  const grn = grns.find(g => g.id === id);
  if (!grn) return res.status(404).json({ error: "GRN record does not exist" });

  grn.inspectorName = inspectorName || "Robert Vance";
  grn.comments = comments || "Final executive authorization completed.";
  
  if (action === "APPROVE") {
    grn.status = "APPROVED";
    grn.qualityAuditPassed = true;

    // Apply quantities to inventory if it wasn't done yet
    grn.items.forEach(item => {
      const prod = products.find(p => p.sku === item.sku);
      if (prod) {
        prod.qty += item.qtyReceived;
      }
    });

    const auditRecord = {
      id: `AUD_${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: new Date().toISOString(),
      username: "manager",
      ip: "10.120.45.14",
      module: "ERP",
      action: "GRN_APPROVED_SECURE",
      detail: `Approved Goods Receipt: ${id} by inspector ${inspectorName}. Stocks finalized in standard racks.`,
      severity: "INFO"
    };
    auditLogs.unshift(auditRecord);
    broadcastSystemEvent("AUDIT_NEW", auditRecord);
  } else {
    grn.status = "REJECTED";
    grn.qualityAuditPassed = false;

    const auditRecord = {
      id: `AUD_${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: new Date().toISOString(),
      username: "manager",
      ip: "10.120.45.14",
      module: "ERP",
      action: "GRN_REJECTED_QUARANTINE",
      detail: `Rejected Goods Receipt: ${id} by inspector ${inspectorName}. Material placed under secure quarantine hold.`,
      severity: "WARN"
    };
    auditLogs.unshift(auditRecord);
    broadcastSystemEvent("AUDIT_NEW", auditRecord);
  }

  res.json(grn);
});

// ============================================================================
// GEMINI SMART ANALYTICS CO-PILOT ENDPOINT
// ============================================================================
app.post("/api/gemini/analyze-threats", async (req, res) => {
  const gemini = getGeminiClient();
  if (!gemini) {
    return res.status(200).json({
      success: false,
      error: "Gemini API integration is waiting for your API key. To enable active threat assessment, click on 'Settings > Secrets' on the upper right in Google AI Studio, add a GEMINI_API_KEY secret, and retry.",
    });
  }

  const { logsToAnalyze, contextType } = req.body;
  if (!logsToAnalyze || !Array.isArray(logsToAnalyze)) {
    return res.status(400).json({ error: "Missing telemetry/log vectors for analysis." });
  }

  try {
    const prompt = `Analyze the following security audit syslog markers collected from our ERP platform and threat vectors database.
Context Type: ${contextType || "General Security Log Forensic Report"}

Telemetry Log Lines:
${JSON.stringify(logsToAnalyze, null, 2)}

Provide a fully detailed, professional cybersecurity forensic report styled as a senior SOC principal architect and certified threat investigator. Include:
1. RISK SEVERITY INDEX: An evaluation score out of 10.
2. THREAT SYNOPIS: Identify what active hacking, brute-force, SQLi, or physical supply chain access anomalies are mapped by these lines.
3. IMPACT ANALYSIS: What core database records (users, products, grns) are in danger.
4. INCIDENT CONTROLS (DETAILED REMEDIAL PLAYBOOK): Actionable defense steps matching standard Security CIS guidelines (e.g. Rate limiting key paths, blocking malicious IP blocks, reviewing GRN auditing limits, applying JWT signature cycles).
5. ENTERPRISE GATEWAY HARDENING RECOMMENDATION: Provide concrete Node.js Express middleware configuration, secure HTTP headers (e.g. Helmet), rate limiting rules, or OWASP compliance logic to harden the API layer against this type of system probe.

Format the response cleanly in pure markdown using high contrast, technical headings, tables, or item lists. Keep it highly professional, precise, and without any pleasantries. Ensure you mention specific IPs, dates, or SKUs from the provided logs to make it extremely tailored to this deployment.`;

    const response = await gemini.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    res.json({
      success: true,
      report: response.text,
    });
  } catch (err: any) {
    console.error("Gemini Security Copilot failed:", err);
    res.status(500).json({ error: "Server-side analysis timeout", details: err?.message || err });
  }
});

// ============================================================================
// VITE DEV / PRODUCTION INGRESS HANDLERS
// ============================================================================

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Inject Vite middleware for active reactive compilation
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve production static assets compiled inside /dist
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`=========================================`);
    console.log(`   SECURE ERP & THREAT PLATFORM ACTIVE  `);
    console.log(`   Internal Gate Ingress: Port ${PORT}      `);
    console.log(`=========================================`);
  });
}

startServer();
