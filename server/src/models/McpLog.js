import mongoose from 'mongoose';

const mcpLogSchema = new mongoose.Schema(
  {
    rpcId: { type: String, required: true },
    server: { type: String, default: 'swiggy-food' },
    mode: { type: String, enum: ['live', 'simulated'], default: 'simulated' },
    toolName: { type: String, required: true },
    requestPayload: { type: mongoose.Schema.Types.Mixed },
    responseSummary: { type: mongoose.Schema.Types.Mixed },
    latencyMs: { type: Number, default: 0 },
    status: { type: String, enum: ['ok', 'error'], default: 'ok' },
    calledAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const McpLog = mongoose.models.McpLog || mongoose.model('McpLog', mcpLogSchema);
