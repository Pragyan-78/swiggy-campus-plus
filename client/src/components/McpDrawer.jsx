import React, { useState } from 'react';
import { X, Terminal, Play, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import { useMcp } from '../context/McpContext.jsx';

export default function McpDrawer() {
  const { status, logs, drawerOpen, setDrawerOpen, refreshMcp, runMcpRpc } = useMcp();
  const [testing, setTesting] = useState(false);
  const [lastOutput, setLastOutput] = useState(null);

  if (!drawerOpen) return null;

  const handleTestTool = async (toolName, sampleArgs) => {
    setTesting(true);
    try {
      const res = await runMcpRpc(toolName, sampleArgs);
      setLastOutput({ toolName, res });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex justify-end">
      <div className="bg-slate-950 text-slate-100 w-full max-w-lg h-full flex flex-col shadow-2xl border-l border-slate-800 animate-slide-up">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-emerald-400" />
              <h3 className="font-bold text-sm">Swiggy MCP Inspector</h3>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                {status?.mode || 'simulated'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              JSON-RPC 2.0 • {status?.endpoints?.food || 'https://mcp.swiggy.com/food'}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={refreshMcp} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white">
              <RefreshCw className="w-4 h-4" />
            </button>
            <button onClick={() => setDrawerOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Quick Interactive Tool Runner */}
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Registered MCP Tools ({status?.tools?.length || 0})
            </div>
            <div className="space-y-1.5">
              {(status?.tools || []).map((t) => {
                const sample =
                  t.name === 'find_budget_meals'
                    ? { maxTruePrice: 100, diet: 'veg', sortBy: 'value' }
                    : t.name === 'get_restaurant_menu'
                    ? { restaurantSlug: 'maa-ki-rasoi-gate2' }
                    : t.name === 'apply_best_coupon'
                    ? { restaurantSlug: 'bapu-biryani-house', subtotal: 150 }
                    : t.name === 'estimate_group_delivery_savings'
                    ? { restaurantSlug: 'bapu-biryani-house', memberCount: 4, subtotal: 420 }
                    : t.name === 'update_food_cart'
                    ? { itemSku: 'maa-rajma-chawal', quantity: 1 }
                    : { openLate: true };
                return (
                  <div key={t.name} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-xs text-swiggy-500 font-semibold">{t.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{t.description}</div>
                    </div>
                    <button
                      disabled={testing}
                      onClick={() => handleTestTool(t.name, sample)}
                      className="shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-swiggy-500 text-white text-[11px] font-semibold transition"
                    >
                      <Play className="w-3 h-3" /> Run
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Last RPC Output */}
          {lastOutput && (
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 mb-1.5">
                Live Output — {lastOutput.toolName} ({lastOutput.res.latencyMs}ms)
              </div>
              <pre className="p-3 rounded-xl bg-black/60 border border-emerald-500/30 text-[11px] text-emerald-200 overflow-x-auto max-h-48">
                {JSON.stringify(lastOutput.res.result, null, 2)}
              </pre>
            </div>
          )}

          {/* Call Trace Log */}
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Live Call Trace ({logs.length})
            </div>
            <div className="space-y-2">
              {logs.length === 0 ? (
                <div className="text-xs text-slate-500 italic">Use budget filters, AI chat, or group orders to see live MCP calls.</div>
              ) : (
                logs.map((log) => (
                  <div key={log._id || log.rpcId} className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-[11px] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 font-mono text-white font-semibold">
                        {log.status === 'ok' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <AlertCircle className="w-3.5 h-3.5 text-red-400" />
                        )}
                        {log.toolName}
                      </span>
                      <span className="text-slate-400 font-mono">{log.latencyMs}ms</span>
                    </div>
                    <div className="text-slate-400 font-mono text-[10px] truncate">
                      args: {JSON.stringify(log.requestPayload?.params?.arguments || {})}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
