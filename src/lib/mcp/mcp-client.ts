export interface MCPTool {
  name: string;
  description: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, { type: string; description: string; enum?: string[] }>;
    required?: string[];
  };
}

export interface MCPResource {
  uri: string;
  name: string;
  description: string;
  mimeType?: string;
}

export interface MCPConnector {
  name: string;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  healthCheck(): Promise<{ status: 'ok' | 'error'; message?: string; lastChecked: Date }>;
  tools?: MCPTool[];
  resources?: MCPResource[];
  executeTool?(name: string, args: Record<string, unknown>): Promise<unknown>;
}

export interface MCPConfig {
  mode: 'mock' | 'production';
  endpoint?: string;
  apiKey?: string;
}

export function getMCPMode(): 'mock' | 'production' {
  return (process.env.MCP_MODE as 'mock' | 'production') || 'mock';
}
