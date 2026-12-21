import React, { useState } from 'react';
import { X, Sparkles, Send, Terminal, ShoppingBag } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useMcp } from '../context/McpContext.jsx';

const SAMPLE_PROMPTS = [
  'Best filling veg meal under ₹100',
  'High protein dinner under ₹150',
  'Cheap late night exam snacks',
  'Biryani for 3 hostel friends',
];

export default function AiChatDrawer({ open, onClose, onOrderMeal }) {
  const { refreshMcp } = useMcp();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hey! I am Swiggy Campus AI powered by Swiggy MCP. Tell me your budget, craving, or time — I will calculate TruePrice™ (including delivery & GST) and pick the best value meals.',
      picks: [],
      mcpCalls: [],
    },
  ]);

  if (!open) return null;

  const sendPrompt = async (text) => {
    const prompt = (text ?? input).trim();
    if (!prompt || loading) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: prompt }]);
    setLoading(true);
    try {
      const res = await apiRequest('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ prompt }),
      });
      await refreshMcp();
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.reply,
          picks: res.recommendations || [],
          mcpCalls: res.mcpCalls || [],
          provider: res.provider,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: `Error: ${err.message}`, picks: [], mcpCalls: [] },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex justify-end">
      <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-slate-200 animate-slide-up">
        <div className="px-5 py-4 bg-gradient-to-r from-ink to-slate-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-swiggy-500 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm">Swiggy Campus AI</h3>
              <p className="text-[11px] text-slate-300">Budget-aware • Swiggy MCP Orchestrated</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
          {messages.map((m, idx) => (
            <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[90%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-swiggy-500 text-white font-medium rounded-br-sm'
                    : 'bg-white border border-slate-200 text-ink rounded-bl-sm shadow-xs'
                }`}
              >
                {m.text.split('**').map((chunk, i) => (i % 2 === 1 ? <strong key={i}>{chunk}</strong> : chunk))}
              </div>

              {/* MCP Tool Calls Chip Strip */}
              {m.mcpCalls?.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {m.mcpCalls.map((c, ci) => (
                    <span
                      key={ci}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200"
                    >
                      <Terminal className="w-2.5 h-2.5" />
                      {c.tool} ({c.latencyMs}ms)
                    </span>
                  ))}
                </div>
              )}

              {/* Inline Recommended Cards */}
              {m.picks?.length > 0 && (
                <div className="w-full space-y-1.5 mt-2">
                  {m.picks.slice(0, 3).map((pick) => (
                    <div
                      key={pick.sku}
                      className="p-2.5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-2.5 shadow-xs"
                    >
                      <img
                        src={pick.imageUrl || '/images/rajma-chawal.jpg'}
                        alt={pick.name}
                        className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-200"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="font-extrabold text-xs text-ink truncate">{pick.name}</div>
                        <div className="text-[10px] text-slate-500 truncate">
                          {pick.restaurantName} • {pick.portionGrams}g • {pick.proteinGrams}g P
                        </div>
                        <div className="text-[11px] font-extrabold text-brandGreen mt-0.5">
                          ₹{pick.pricing.totalPrice} TruePrice{' '}
                          <span className="text-slate-400 font-normal">({pick.aiScore}% match)</span>
                        </div>
                      </div>
                      <button
                        onClick={() => onOrderMeal(pick, 'ai-pick')}
                        className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-brandGreen text-white text-[11px] font-extrabold hover:bg-brandGreen-dark"
                      >
                        <ShoppingBag className="w-3 h-3" /> ADD
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="text-xs text-slate-500 italic flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-swiggy-500 animate-spin" /> Calling Swiggy MCP tools & ranking...
            </div>
          )}
        </div>

        {/* Quick Prompts + Input */}
        <div className="p-3 bg-white border-t border-slate-200 space-y-2.5">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {SAMPLE_PROMPTS.map((sp) => (
              <button
                key={sp}
                onClick={() => sendPrompt(sp)}
                className="shrink-0 px-2.5 py-1 rounded-full bg-orange-50 text-swiggy-700 border border-swiggy-200 text-[11px] font-semibold hover:bg-swiggy-100 transition"
              >
                {sp}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt();
            }}
            className="flex items-center gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Try: "high protein veg meal under ₹140"'
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-swiggy-500"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2.5 rounded-xl bg-swiggy-500 text-white hover:bg-swiggy-600 disabled:opacity-50 transition"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
