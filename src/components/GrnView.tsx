import React, { useState } from "react";
import { Grn, AccessRole, Product, GrnItem } from "../types";
import { 
  ClipboardCheck, HardDriveUpload, CheckSquare, Plus, Trash2, 
  UserCheck, ShieldCheck, HelpCircle, FileText, CheckCircle2, AlertOctagon, Archive
} from "lucide-react";
import { motion } from "motion/react";

interface GrnProps {
  activeRole: AccessRole;
  grns: Grn[];
  products: Product[];
  onCreateGrn: (grnData: any) => void;
  onApproveGrn: (id: string, action: "APPROVE" | "REJECT", comments: string) => void;
  onShowToast: (msg: string, type: "success" | "error" | "info" | "warning") => void;
}

export default function GrnView({
  activeRole,
  grns,
  products,
  onCreateGrn,
  onApproveGrn,
  onShowToast
}: GrnProps) {
  const [activeTab, setActiveTab] = useState<"HISTORY" | "CREATE">("HISTORY");
  
  // Create GRN Form state
  const [poReference, setPoReference] = useState("PO-30124");
  const [vendorName, setVendorName] = useState("Axiom Semiconductor GMBH");
  const [invoiceNumber, setInvoiceNumber] = useState("AXM-880-INV");
  const [qualityAuditPassed, setQualityAuditPassed] = useState(true);
  const [comments, setComments] = useState("Cargo delivered securely via heavy transport. Visual inspection clears.");

  // Items under active layout build within the form
  const [formItems, setFormItems] = useState<GrnItem[]>([
    { sku: "ERP-CH-SEC22", name: "Optic Core Transceiver V2", qtyOrdered: 100, qtyReceived: 100, unitPrice: 1250, accepted: true }
  ]);

  // Temporary item inputs
  const [tempSku, setTempSku] = useState("");
  const [tempName, setTempName] = useState("");
  const [tempQtyOrdered, setTempQtyOrdered] = useState("50");
  const [tempQtyReceived, setTempQtyReceived] = useState("50");
  const [tempPrice, setTempPrice] = useState("100");
  const [tempAccepted, setTempAccepted] = useState(true);

  // Approval comments mapping
  const [approvalComments, setApprovalComments] = useState<{ [grnId: string]: string }>({});

  const writePermission = activeRole === "ADMIN" || activeRole === "MANAGER";

  // Pre-fill fields if catalog SKU is typed
  const handleSkuBlur = () => {
    const matched = products.find(p => p.sku === tempSku || p.sku.toLowerCase() === tempSku.toLowerCase());
    if (matched) {
      setTempName(matched.name);
      setTempPrice(String(matched.price));
    }
  };

  const handleAddItem = () => {
    if (!tempSku || !tempQtyReceived || !tempPrice) {
      onShowToast("Configure item identifier codes, counts, and unit pricing.", "warning");
      return;
    }
    const newItem: GrnItem = {
      sku: tempSku.toUpperCase(),
      name: tempName || "General SKU Intake Component",
      qtyOrdered: Number(tempQtyOrdered) || Number(tempQtyReceived),
      qtyReceived: Number(tempQtyReceived),
      unitPrice: Number(tempPrice),
      accepted: tempAccepted
    };
    setFormItems(prev => [...prev, newItem]);
    // Reset
    setTempSku("");
    setTempName("");
    setTempQtyOrdered("50");
    setTempQtyReceived("50");
    setTempPrice("100");
    setTempAccepted(true);
  };

  const handleRemoveItem = (index: number) => {
    setFormItems(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmitGrn = (e: React.FormEvent) => {
    e.preventDefault();
    if (formItems.length === 0) {
      onShowToast("Please map at least one item list to commit Goods Receipt Note.", "warning");
      return;
    }
    onCreateGrn({
      poReference,
      vendorName,
      invoiceNumber,
      receivedBy: activeRole.toLowerCase(),
      items: formItems,
      qualityAuditPassed,
      comments
    });
    // Reset form state, redirect to track ledger
    setFormItems([{ sku: "ERP-CH-SEC22", name: "Optic Core Transceiver V2", qtyOrdered: 100, qtyReceived: 100, unitPrice: 1250, accepted: true }]);
    setComments("Cargo delivered securely via heavy transport. Visual inspection clears.");
    setActiveTab("HISTORY");
  };

  return (
    <div className="space-y-6" id="grn-tab-content">
      {/* View Header */}
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-emerald-450 text-emerald-400" />
            Goods Receipt Note (GRN) Execution Center
          </h2>
          <p className="text-xs text-slate-400">Log incoming goods notes, match purchase orders, run structural audits, and finalize inventory approvals</p>
        </div>

        {/* Action Selection Tabs */}
        <div className="flex bg-slate-950 border border-slate-800 p-0.5 rounded-xl">
          <button
            onClick={() => setActiveTab("HISTORY")}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${activeTab === "HISTORY" ? "bg-slate-800 text-slate-100" : "text-slate-500 hover:text-slate-350"}`}
          >
            Track Audit Ledger ({grns.length})
          </button>
          <button
            onClick={() => setActiveTab("CREATE")}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${activeTab === "CREATE" ? "bg-slate-800 text-slate-100" : "text-slate-500 hover:text-slate-350"}`}
          >
            Create New Receipt Note
          </button>
        </div>
      </div>

      {activeTab === "CREATE" ? (
        /* CREATOR INTAKE FORM VIEW */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <form onSubmit={handleSubmitGrn} className="p-6 bg-slate-950/80 border border-slate-850 rounded-2xl space-y-6 font-mono text-xs">
              <h3 className="text-sm font-bold text-slate-200 border-b border-slate-850 pb-2 flex items-center gap-2">
                <FileText className="h-4 w-4 text-emerald-400" /> General Receipt Attributes
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1.5 font-bold">Purchase Order Reference (PO)</label>
                  <input
                    type="text"
                    className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded px-3 py-2 text-slate-100 outline-none"
                    value={poReference}
                    onChange={(e) => setPoReference(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1.5 font-bold">Vendor Name Designation</label>
                  <input
                    type="text"
                    className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded px-3 py-2 text-slate-100 outline-none"
                    value={vendorName}
                    onChange={(e) => setVendorName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1.5 font-bold">Commercial Invoice Number</label>
                  <input
                    type="text"
                    className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded px-3 py-2 text-slate-100 outline-none"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                  />
                </div>
              </div>

              {/* Items Table within Creator form */}
              <div className="space-y-3">
                <p className="font-bold text-slate-300">Items Pack List Receipt Ledger:</p>
                <div className="border border-slate-850 rounded-lg overflow-hidden bg-slate-900/40">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-900 border-b border-slate-850 text-[10px] text-slate-500 uppercase">
                        <th className="p-2.5">SKU</th>
                        <th className="p-2.5">Description Title</th>
                        <th className="p-2.5 text-right">Ordered</th>
                        <th className="p-2.5 text-right">Received</th>
                        <th className="p-2.5 text-right">Unit Val ($)</th>
                        <th className="p-2.5 text-center">QA Audit</th>
                        <th className="p-2.5 text-center">Wipe</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850 text-[11px]">
                      {formItems.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-6 text-center text-slate-600 italic">No cargo item records linked. Add items using the model below.</td>
                        </tr>
                      ) : (
                        formItems.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-900/20">
                            <td className="p-2.5 font-bold text-slate-200">{item.sku}</td>
                            <td className="p-2.5 text-slate-350">{item.name}</td>
                            <td className="p-2.5 text-right text-slate-400">{item.qtyOrdered}</td>
                            <td className="p-2.5 text-right text-emerald-400 font-bold">{item.qtyReceived}</td>
                            <td className="p-2.5 text-right text-slate-400">${item.unitPrice}</td>
                            <td className="p-2.5 text-center">
                              <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${item.accepted ? "bg-emerald-500/10 text-emerald-400 border border-emerald-555/20" : "bg-red-500/10 text-red-400 border border-red-500/20"}`}>
                                {item.accepted ? "CLEAR" : "FAIL_QUARANTINE"}
                              </span>
                            </td>
                            <td className="p-2.5 text-center">
                              <button type="button" onClick={() => handleRemoveItem(idx)} className="text-red-400 hover:text-red-300">
                                <Trash2 className="h-3.5 w-3.5 mx-auto" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Inspector/Audit Remarks */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-250 border-b border-slate-850 pb-2">Checkpoint Verification Checks</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-900/60 p-4 rounded-xl border border-slate-850">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="passCheck"
                      className="cursor-pointer accent-emerald-550 scale-105"
                      checked={qualityAuditPassed}
                      onChange={(e) => setQualityAuditPassed(e.target.checked)}
                    />
                    <label htmlFor="passCheck" className="cursor-pointer text-slate-300 select-none">
                      Audit Checks Passed (Seal clear)
                    </label>
                  </div>
                  <div className="text-[10px] text-slate-500 sm:col-span-2">
                    Note: Unchecking quality checks routes this cargo intake direct to physical quarantine warehouses. Threat alarms will log inside the system.
                  </div>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1.5 font-bold">Inspector Notes / Verification checklist</label>
                  <textarea
                    rows={3}
                    className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded px-3 py-2 text-slate-250 outline-none"
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                  />
                </div>
              </div>

              {/* Compile and Issue Note */}
              <div className="pt-4 flex justify-end gap-3 border-t border-slate-850">
                <button
                  type="submit"
                  className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-lg shadow-xl hover:shadow-emerald-500/10 transition-all outline-none"
                >
                  Confirm and Commit GRN Receipt
                </button>
              </div>
            </form>
          </div>

          {/* SIDE ADDER WIDGET */}
          <div className="p-5 bg-slate-950/80 border border-slate-850 rounded-2xl font-mono text-xs space-y-4 self-start">
            <h4 className="text-sm font-bold text-slate-100 flex items-center gap-1.5 border-b border-slate-850 pb-2">
              <Plus className="h-4 w-4 text-emerald-400" />
              Add Receipt Item Row
            </h4>
            
            <div className="space-y-3">
              <div>
                <label className="block text-slate-400 mb-1 font-bold">Catalog SKU Code</label>
                <input
                  type="text"
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 outline-none placeholder:text-slate-700"
                  placeholder="e.g. ERP-CH-SEC22"
                  value={tempSku}
                  onChange={(e) => setTempSku(e.target.value)}
                  onBlur={handleSkuBlur}
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-bold">Item Description Title</label>
                <input
                  type="text"
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 outline-none"
                  placeholder="e.g. Laser Cores"
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1 font-bold font-mono">Ordered Qty</label>
                  <input
                    type="number"
                    className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 outline-none"
                    value={tempQtyOrdered}
                    onChange={(e) => setTempQtyOrdered(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-bold">Received Qty</label>
                  <input
                    type="number"
                    className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 outline-none"
                    value={tempQtyReceived}
                    onChange={(e) => setTempQtyReceived(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-bold">Intake Unit Pricing ($)</label>
                <input
                  type="number"
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 outline-none"
                  value={tempPrice}
                  onChange={(e) => setTempPrice(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="tempQualCheck"
                  className="cursor-pointer"
                  checked={tempAccepted}
                  onChange={(e) => setTempAccepted(e.target.checked)}
                />
                <label htmlFor="tempQualCheck" className="cursor-pointer text-slate-300">
                  Item passes seal inspection
                </label>
              </div>

              <button
                type="button"
                onClick={handleAddItem}
                className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg hover:text-white font-bold transition-all border border-slate-705 mt-2"
              >
                Insert Item Into Table
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* HISTORIC LEDGER LIST VIEW & APPROVAL DESK */
        <div className="space-y-6">
          {grns.map((grn) => (
            <div key={grn.id} className="bg-slate-950/85 border border-slate-850 rounded-2xl overflow-hidden shadow-xl" id={`grn-ledger-${grn.id}`}>
              {/* Header block */}
              <div className="p-4 bg-slate-900/60 border-b border-slate-850 flex flex-wrap justify-between items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${
                    grn.status === "APPROVED" ? "bg-emerald-500/10 text-emerald-450 border border-emerald-500/20" : 
                    grn.status === "REJECTED" ? "bg-red-500/10 text-red-400 border border-red-500/20" :
                    "bg-amber-400/10 text-amber-400 border border-amber-400/20 animate-pulse"
                  }`}>
                    <Archive className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-slate-100 font-bold text-sm">
                      <span>{grn.id}</span>
                      <span className="text-[10px] text-slate-450 font-mono text-slate-450 bg-slate-800/80 px-2 py-0.5 rounded">
                        PO Link: {grn.poReference}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-450 font-mono mt-0.5">Received date: {new Date(grn.receivedDate).toLocaleString()}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Total Evaluated Val</p>
                    <p className="text-sm font-extrabold text-slate-200">${grn.totalAmount.toLocaleString()}</p>
                  </div>
                  <div className={`text-xs px-3 py-1 rounded-full font-bold tracking-tight border ${
                    grn.status === "APPROVED" ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" : 
                    grn.status === "REJECTED" ? "bg-red-500/15 text-red-500 border-red-500/30" :
                    "bg-amber-500/15 text-amber-500 border-amber-550-30 hover:animate-pulse"
                  }`}>
                    {grn.status}
                  </div>
                </div>
              </div>

              {/* Vendor & General Content Grid */}
              <div className="p-5 font-mono text-xs grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest">Supplier Properties</p>
                  <p className="text-slate-200 font-bold font-sans text-sm">{grn.vendorName}</p>
                  <p className="text-slate-405 font-mono">Invoice reference: {grn.invoiceNumber}</p>
                  <p className="text-slate-420">Clerk register log: {grn.receivedBy}</p>
                </div>

                <div className="space-y-2 md:col-span-2">
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest">Inspector Checklist & Verifications</p>
                  <div className="p-3 bg-slate-900/40 border border-slate-850 rounded-xl space-y-1.5">
                    <div className="flex justify-between text-slate-300">
                      <span>Seal verification pass:</span>
                      <span className={grn.qualityAuditPassed ? "text-emerald-400 font-bold" : "text-red-400 font-bold"}>
                        {grn.qualityAuditPassed ? "✓ CONFIRMED" : "✖ FAILED / QUARANTINED"}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Remarks:</span> <span className="text-slate-300 italic">"{grn.comments}"</span>
                    </div>
                    {grn.inspectorName && (
                      <div className="text-[10px] text-slate-500 border-t border-slate-850/50 pt-1.5 mt-1.5 flex items-center gap-1.5">
                        <UserCheck className="h-3 w-3" /> Signed off authorization agent: {grn.inspectorName}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Rendered item mappings */}
              <div className="px-5 pb-5 font-mono text-[11px]">
                <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-2 font-bold">Consigned Cargo Line Items</p>
                <div className="border border-slate-850/60 rounded-lg overflow-hidden bg-slate-900/20">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-900/70 text-[9px] text-slate-420 font-bold tracking-wider uppercase border-b border-slate-850">
                        <th className="p-2">Product SKU</th>
                        <th className="p-2">Spec Title</th>
                        <th className="p-2 text-right">Order Limit</th>
                        <th className="p-2 text-right">Receipt Cap</th>
                        <th className="p-2 text-right">Intake Price</th>
                        <th className="p-2 text-right">Subtotal</th>
                        <th className="p-2 text-center text-slate-400">Inspected Clear</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850/50">
                      {grn.items.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-900/10 text-slate-300">
                          <td className="p-2 font-bold text-slate-100">{item.sku}</td>
                          <td className="p-2 text-slate-400">{item.name}</td>
                          <td className="p-2 text-right">{item.qtyOrdered}</td>
                          <td className="p-2 text-right font-bold text-emerald-400">{item.qtyReceived}</td>
                          <td className="p-2 text-right">${item.unitPrice}</td>
                          <td className="p-2 text-right text-slate-100 font-bold">${(item.qtyReceived * item.unitPrice).toLocaleString()}</td>
                          <td className="p-2 text-center">
                            <span className={item.accepted ? "text-emerald-500 font-bold" : "text-red-500 font-bold"}>
                              {item.accepted ? "✓ ACCEPTED" : "✖ QUARANTINE HOLD"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Manager/Admin Interactive authorization forms */}
                {grn.status === "PENDING_APPROVAL" && (
                  <div className="mt-5 p-4 bg-slate-900/70 border border-slate-800 rounded-xl space-y-3">
                    <p className="text-xs font-bold text-slate-100 flex items-center gap-1.5 uppercase font-sans">
                      <ShieldCheck className="h-4 w-4 text-amber-500" />
                      Executive Release Authority Block
                    </p>
                    
                    {writePermission ? (
                      <div className="space-y-3">
                        <div className="flex gap-2.5">
                          <input
                            type="text"
                            placeholder="Enter administrative action report comments here..."
                            className="bg-slate-950 border border-slate-850 px-3 py-2 text-xs rounded-lg flex-grow text-slate-100 outline-none"
                            value={approvalComments[grn.id] ?? ""}
                            onChange={(e) => setApprovalComments(prev => ({ ...prev, [grn.id]: e.target.value }))}
                          />
                          <button
                            onClick={() => onApproveGrn(grn.id, "APPROVE", approvalComments[grn.id] || "Receipt verified under mechanical audit.")}
                            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 font-bold font-sans text-xs text-white rounded-lg transition-all shadow-md active:scale-95"
                          >
                            Approve Intake
                          </button>
                          <button
                            onClick={() => onApproveGrn(grn.id, "REJECT", approvalComments[grn.id] || "Consigned weight deviation or compliance failure.")}
                            className="px-4 py-2 bg-red-700 hover:bg-red-650 font-bold font-sans text-xs text-white rounded-lg transition-all shadow-md active:scale-95"
                          >
                            Reject & Quarantine
                          </button>
                        </div>
                        <p className="text-[10px] text-slate-550 text-slate-505 text-slate-550 text-slate-500">Your approval authorizes consolidated ledger systems to automatically increment inventory stock tallies across assigned warehouse physical locations.</p>
                      </div>
                    ) : (
                      <p className="text-xs text-amber-500 font-mono">
                        ⚠ ACCESS RESTRICTED: Your active clearance level ({activeRole}) is insufficient to execute signature release. Relog as MANAGER / ADMIN to enable approval buttons.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
