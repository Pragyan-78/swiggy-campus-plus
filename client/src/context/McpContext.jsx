import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { apiRequest } from '../lib/api.js';

const McpContext = createContext(null);

export function McpProvider({ children }) {
  const [status, setStatus] = useState(null);
  const [logs, setLogs] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const refreshMcp = useCallback(async () => {
    try {
      const [s, l] = await Promise.all([apiRequest('/api/mcp/status'), apiRequest('/api/mcp/logs?limit=25')]);
      setStatus(s);
      setLogs(l.logs || []);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    refreshMcp();
  }, [refreshMcp]);

  const runMcpRpc = useCallback(
    async (toolName, args = {}) => {
      const res = await apiRequest('/api/mcp/rpc', {
        method: 'POST',
        body: JSON.stringify({ jsonrpc: '2.0', id: `ui-${Date.now()}`, method: 'tools/call', params: { name: toolName, arguments: args } }),
      });
      await refreshMcp();
      return res;
    },
    [refreshMcp]
  );

  return (
    <McpContext.Provider value={{ status, logs, drawerOpen, setDrawerOpen, refreshMcp, runMcpRpc }}>
      {children}
    </McpContext.Provider>
  );
}

export function useMcp() {
  return useContext(McpContext);
}
