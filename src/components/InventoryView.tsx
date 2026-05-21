import React, { useState } from "react";
import { Product, AccessRole } from "../types";
import { Search, Plus, Filter, Package, AlertTriangle, Layers, MapPin, RefreshCw, Layers2, Info } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface InventoryProps {
  activeRole: AccessRole;
  products: Product[];
  onCreateProduct: (pData: any) => void;
  onUpdateStock: (sku: string, qty: number, type: "ADD" | "SUBTRACT") => void;
  onShowToast: (msg: string, type: "success" | "error" | "info" | "warning") => void;
}

export default function InventoryView({
  activeRole,
  products,
  onCreateProduct,
  onUpdateStock,
  onShowToast
}: InventoryProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedWarehouse, setSelectedWarehouse] = useState("ALL");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [showAddModal, setShowAddModal] = useState(false);

  // New product inputs
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState("Core Electronics");
  const [warehouse, setWarehouse] = useState("Vault Alpha");
  const [qty, setQty] = useState("");
  const [threshold, setThreshold] = useState("");
  const [price, setPrice] = useState("");
  const [unit, setUnit] = useState("PCS");

  // Stock change input mapping
  const [stockDelta, setStockDelta] = useState<{ [sku: string]: string }>({});

  const writePermission = activeRole === "ADMIN" || activeRole === "MANAGER";

  // Filter products
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.sku.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesWarehouse = selectedWarehouse === "ALL" || p.warehouse.toLowerCase().includes(selectedWarehouse.toLowerCase());
    const matchesCategory = selectedCategory === "ALL" || p.category.toLowerCase() === selectedCategory.toLowerCase();
    return matchesSearch && matchesWarehouse && matchesCategory;
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !sku || !price) {
      onShowToast("Please configure SKU, Description name, and pricing.", "warning");
      return;
    }
    onCreateProduct({
      name,
      sku,
      category,
      warehouse,
      qty: Number(qty) || 0,
      threshold: Number(threshold) || 12,
      price: Number(price) || 0,
      unit
    });
    // Reset
    setName("");
    setSku("");
    setQty("");
    setThreshold("");
    setPrice("");
    setShowAddModal(false);
  };

  const handleStockClick = (pSku: string, mode: "ADD" | "SUBTRACT") => {
    const deltaStr = stockDelta[pSku];
    const delta = Number(deltaStr);
    if (isNaN(delta) || delta <= 0) {
      onShowToast("Enter a healthy positive replenishment quantity integer.", "warning");
      return;
    }
    onUpdateStock(pSku, delta, mode);
    setStockDelta(prev => ({ ...prev, [pSku]: "" }));
  };

  const categories = Array.from(new Set(products.map(p => p.category)));
  const warehouses = Array.from(new Set(products.map(p => p.warehouse)));

  return (
    <div className="space-y-6" id="inventory-tab-content">
      {/* Title with Statistics Strip */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Package className="h-5 w-5 text-blue-400" />
            Compliance ERP Warehouse Inventory Registry
          </h2>
          <p className="text-xs text-slate-400">Deploy warehouse quantities, reconcile physical stocks, and register new hardware SKUs</p>
        </div>

        {writePermission && (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-xs px-4 py-2.5 rounded-lg shadow-xl hover:shadow-blue-500/15 transition-all outline-none"
          >
            <Plus className="h-4 w-4" /> Register New Product SKU
          </button>
        )}
      </div>

      {/* Constraints and Warning Notification banner */}
      {!writePermission && (
        <div className="p-3 bg-blue-950/40 border border-blue-900 rounded-lg text-xs text-blue-300 flex items-center gap-2 font-mono">
          <Info className="h-4 w-4 text-blue-400 shrink-0" />
          <span>SECURITY POLICY: Your active account role ({activeRole}) is granted Read-Only access. Stock reconciliation actions require ADMIN/MANAGER permissions.</span>
        </div>
      )}

      {/* Filter and Search workspace bar */}
      <div className="p-4 bg-slate-950/80 border border-slate-850 rounded-xl grid grid-cols-1 md:grid-cols-4 gap-3 shadow-md">
        {/* Search Input */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-slate-500" />
          </span>
          <input
            type="text"
            className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-lg text-xs text-slate-100 pl-9 pr-3 py-2.5 outline-none font-mono placeholder:text-slate-600"
            placeholder="Search SKU or Name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Category Pick */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Layers className="h-3.5 w-3.5 text-slate-500" />
          </span>
          <select
            className="w-full bg-slate-900 border border-slate-800 text-xs text-slate-400 pl-9 pr-3 py-2.5 rounded-lg outline-none cursor-pointer"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="ALL">All Categories</option>
            {categories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* Warehouse Zone Select */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <MapPin className="h-3.5 w-3.5 text-slate-500" />
          </span>
          <select
            className="w-full bg-slate-900 border border-slate-800 text-xs text-slate-400 pl-9 pr-3 py-2.5 rounded-lg outline-none cursor-pointer"
            value={selectedWarehouse}
            onChange={(e) => setSelectedWarehouse(e.target.value)}
          >
            <option value="ALL">All Warehouse Sectors</option>
            {warehouses.map(w => (
              <option key={w} value={w}>{w}</option>
            ))}
          </select>
        </div>

        {/* Inventory Counts label */}
        <div className="bg-slate-900/60 border border-slate-850 px-3 py-2 rounded-lg flex items-center justify-between text-xs font-mono text-slate-400">
          <span>Active SKUs Found:</span>
          <span className="font-bold text-slate-100">{filteredProducts.length}</span>
        </div>
      </div>

      {/* Core Inventory Table */}
      <div className="bg-slate-950/80 border border-slate-850 rounded-2xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-850 bg-slate-900/60 text-[10px] text-slate-400 font-mono uppercase tracking-wider">
                <th className="p-4">SKU / ID</th>
                <th className="p-4">Item Description</th>
                <th className="p-4">Facility Cluster</th>
                <th className="p-4 text-right">Available Qty</th>
                <th className="p-4 text-right">Unit Price</th>
                <th className="p-4 text-right">Total Net Capital</th>
                <th className="p-4 text-center">Status</th>
                {writePermission && <th className="p-4 text-center">Audited Change Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-850 font-mono text-xs">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={writePermission ? 8 : 7} className="p-12 text-center text-slate-500 italic">
                    Query empty: No catalog item matching specified search parameters.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const underThreshold = p.qty < p.threshold;
                  return (
                    <tr 
                      key={p.sku} 
                      className={`hover:bg-slate-900/40 transition-colors ${underThreshold ? "bg-red-500/[0.02]" : ""}`}
                    >
                      <td className="p-4 font-semibold text-slate-200">
                        <div>{p.sku}</div>
                        <div className="text-[10px] text-slate-500 font-light font-mono">{p.id}</div>
                      </td>
                      <td className="p-4">
                        <div className="text-slate-100 font-sans font-medium">{p.name}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{p.category}</div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1.5 text-slate-300">
                          <MapPin className="h-3 w-3 text-slate-500" />
                          {p.warehouse}
                        </div>
                      </td>
                      <td className={`p-4 text-right font-bold ${underThreshold ? "text-red-400" : "text-emerald-400"}`}>
                        {p.qty.toLocaleString()} <span className="text-[10px] text-slate-500 font-normal">{p.unit}</span>
                      </td>
                      <td className="p-4 text-right text-slate-300">
                        ${p.price.toLocaleString()}
                      </td>
                      <td className="p-4 text-right text-slate-100 font-bold">
                        ${(p.price * p.qty).toLocaleString()}
                      </td>
                      <td className="p-4">
                        <div className="flex justify-center">
                          {underThreshold ? (
                            <span className="flex items-center gap-1.5 bg-red-400/10 border border-red-500/20 px-2 py-0.5 rounded text-[10px] font-bold text-red-400 tracking-tight uppercase">
                              <AlertTriangle className="h-2.5 w-2.5" /> Deficit State
                            </span>
                          ) : (
                            <span className="flex items-center gap-1.5 bg-emerald-400/10 border border-emerald-500/20 px-2 py-0.5 rounded text-[10px] font-bold text-emerald-400 tracking-tight uppercase">
                              Secure Norm
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Stock Adjustment Operations */}
                      {writePermission && (
                        <td className="p-4">
                          <div className="flex items-center justify-center gap-1.5">
                            <input
                              type="number"
                              className="w-16 bg-slate-900 border border-slate-800 text-xs text-center text-slate-200 rounded p-1 outline-none font-bold"
                              placeholder="0"
                              value={stockDelta[p.sku] ?? ""}
                              onChange={(e) => setStockDelta(prev => ({ ...prev, [p.sku]: e.target.value }))}
                            />
                            <button 
                              onClick={() => handleStockClick(p.sku, "ADD")}
                              className="px-2.5 py-1 bg-blue-950/80 border border-blue-700/60 hover:bg-blue-900 text-blue-200 rounded text-[10px] font-bold transition-all"
                            >
                              Add Stock
                            </button>
                            <button 
                              onClick={() => handleStockClick(p.sku, "SUBTRACT")}
                              className="px-2.5 py-1 bg-red-950/80 border border-red-700/60 hover:bg-red-900 text-red-200 rounded text-[10px] font-bold transition-all"
                            >
                              Deduct
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Catalog Item Modal Dialog */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-950 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden"
            >
              <div className="p-5 border-b border-slate-850 bg-slate-900/60 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-100">Enterprise Product SKU Registration</h3>
                  <p className="text-xs text-slate-400">Provide certified inventory properties to populate database ledger mapping</p>
                </div>
                <button 
                  onClick={() => setShowAddModal(false)}
                  className="text-slate-400 hover:text-slate-200 text-sm font-semibold"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreate} className="p-6 space-y-4 font-mono text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-400 mb-1.5 font-bold">Product Name / Description</label>
                    <input
                      type="text"
                      className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-2 text-slate-100 outline-none"
                      placeholder="e.g. Optical Array"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1.5 font-bold">Technical SKU Code</label>
                    <input
                      type="text"
                      className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-2 text-slate-100 outline-none"
                      placeholder="e.g. ERP-SKU-990XR"
                      required
                      value={sku}
                      onChange={(e) => setSku(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-400 mb-1.5 font-bold">Category Group</label>
                    <select
                      className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-2 text-slate-300 outline-none"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      <option value="Core Electronics">Core Electronics</option>
                      <option value="Storage Hardware">Storage Hardware</option>
                      <option value="Heavy Machinery">Heavy Machinery</option>
                      <option value="Cold Storage">Cold Storage</option>
                      <option value="Hazardous Materials">Hazardous Materials</option>
                      <option value="Cables/Pipes">Cables/Pipes</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1.5 font-bold">Facility Storage Slot</label>
                    <select
                      className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-2 text-slate-300 outline-none"
                      value={warehouse}
                      onChange={(e) => setWarehouse(e.target.value)}
                    >
                      <option value="Vault Alpha">Vault Alpha</option>
                      <option value="Sector B - Heavy">Sector B - Heavy</option>
                      <option value="Cold Zone 3">Cold Zone 3</option>
                      <option value="Quarantine Zone">Quarantine Zone</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1.5 font-bold">Intake Qty</label>
                    <input
                      type="number"
                      className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-2 text-slate-100 outline-none"
                      placeholder="e.g. 50"
                      value={qty}
                      onChange={(e) => setQty(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1.5 font-bold">Safety Limit</label>
                    <input
                      type="number"
                      className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-2 text-slate-100 outline-none"
                      placeholder="e.g. 10"
                      value={threshold}
                      onChange={(e) => setThreshold(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1.5 font-bold">Unit Price ($)</label>
                    <input
                      type="number"
                      className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-2 text-slate-100 outline-none"
                      placeholder="e.g. 850"
                      required
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1.5 font-bold">Unit Metric</label>
                    <input
                      type="text"
                      className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-2 text-slate-100 outline-none"
                      placeholder="PCS"
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                    />
                  </div>
                </div>

                <div className="pt-4 flex justify-end gap-3 border-t border-slate-850">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded font-bold hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded font-bold transition-colors shadow-lg shadow-blue-500/10"
                  >
                    Confirm Register
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
