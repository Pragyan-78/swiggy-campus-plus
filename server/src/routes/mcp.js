import express from 'express';
import { getMcpStatus, callMcpTool } from '../services/swiggyMcp.js';
import { repo } from '../services/repository.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

// MCP server status & tool manifest
router.get('/status', (_req, res) => {
  res.json(getMcpStatus());
});

// Recent MCP tool call logs for live inspector drawer
router.get(
  '/logs',
  asyncHandler(async (req, res) => {
    const limit = Math.min(50, Number(req.query.limit || 25));
    const logs = await repo.getMcpLogs(limit);
    res.json({ logs });
  })
);

// Standard JSON-RPC 2.0 MCP endpoint (supports tools/list & tools/call)
router.post(
  '/rpc',
  asyncHandler(async (req, res) => {
    const { method, params, id = '1' } = req.body || {};
    if (method === 'tools/list') {
      return res.json({ jsonrpc: '2.0', id, result: { tools: getMcpStatus().tools } });
    }
    if (method === 'tools/call') {
      const toolName = params?.name;
      const args = params?.arguments || {};
      const output = await callMcpTool(toolName, args);
      return res.json(output);
    }
    return res.status(400).json({
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Unsupported MCP method: ${method}` },
    });
  })
);

export default router;
