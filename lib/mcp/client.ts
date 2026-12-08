/**
 * MCP (Model Context Protocol) Client Adapter
 * 
 * Thin server-side adapter for Swiggy MCP integration.
 * Handles timeouts, errors, and automatic fallback to seeded data.
 * 
 * IMPORTANT: Real MCP tool names and schemas are not yet available.
 * This adapter is built generically with TODO placeholders.
 */

import { Event } from '@prisma/client';
import prisma from '../db';

export type DataSource = 'LIVE_MCP' | 'SEEDED' | 'SIMULATED';

export interface MCPConfig {
  enabled: boolean;
  endpoint?: string;
  apiKey?: string;
  timeout: number; // milliseconds
}

export interface MCPResult<T> {
  source: DataSource;
  data: T;
  latencyMs: number;
  error?: string;
}

// In-memory ring buffer for MCP logs (last 100 entries)
const MCP_LOG_BUFFER: Array<{
  timestamp: Date;
  method: string;
  source: DataSource;
  latencyMs: number;
  success: boolean;
  error?: string;
}> = [];

const MAX_LOG_BUFFER_SIZE = 100;

/**
 * Load MCP configuration from environment variables
 */
export function getMCPConfig(): MCPConfig {
  return {
    enabled: process.env.MCP_ENABLED === 'true',
    endpoint: process.env.MCP_ENDPOINT,
    apiKey: process.env.MCP_API_KEY,
    timeout: parseInt(process.env.MCP_TIMEOUT || '5000', 10),
  };
}

/**
 * Log MCP request/response to database and in-memory buffer
 */
async function logMCPCall(
  method: string,
  source: DataSource,
  latencyMs: number,
  success: boolean,
  error?: string
): Promise<void> {
  // Add to ring buffer
  MCP_LOG_BUFFER.push({
    timestamp: new Date(),
    method,
    source,
    latencyMs,
    success,
    error,
  });

  // Keep buffer size limited
  if (MCP_LOG_BUFFER.length > MAX_LOG_BUFFER_SIZE) {
    MCP_LOG_BUFFER.shift();
  }

  // Log to database Event table
  try {
    await prisma.event.create({
      data: {
        type: `mcp_call_${success ? 'success' : 'error'}`,
        metadata: {
          method,
          source,
          latencyMs,
          error: error || null,
        },
        timestamp: new Date(),
      },
    });
  } catch (dbError) {
    // Don't fail the main operation if logging fails
    console.error('[MCP] Failed to log to database:', dbError);
  }

  // Also log to server console
  const logLevel = success ? 'info' : 'error';
  console[logLevel]('[MCP]', {
    method,
    source,
    latencyMs,
    success,
    error,
  });
}

/**
 * Get MCP logs from in-memory buffer (for admin view)
 */
export function getMCPLogs() {
  return [...MCP_LOG_BUFFER]; // Return copy
}

/**
 * Make an MCP request with timeout, error handling, and automatic fallback
 * 
 * @param method - MCP method name (TODO: replace with official tool names)
 * @param params - Request parameters (TODO: replace with official schemas)
 * @param fallbackData - Data to return if MCP is disabled/fails
 * @returns MCPResult with source indicator
 */
export async function mcpRequest<T>(
  method: string,
  params: Record<string, unknown>,
  fallbackData: T
): Promise<MCPResult<T>> {
  const config = getMCPConfig();
  const startTime = Date.now();

  // If MCP is disabled, immediately return seeded data
  if (!config.enabled) {
    const latencyMs = 0;
    await logMCPCall(method, 'SEEDED', latencyMs, true);
    return {
      source: 'SEEDED',
      data: fallbackData,
      latencyMs,
    };
  }

  // Validate MCP configuration
  if (!config.endpoint || !config.apiKey) {
    console.warn('[MCP] MCP enabled but endpoint or API key missing');
    const latencyMs = Date.now() - startTime;
    await logMCPCall(method, 'SEEDED', latencyMs, false, 'Missing configuration');
    return {
      source: 'SEEDED',
      data: fallbackData,
      latencyMs,
      error: 'Missing configuration',
    };
  }

  // Create abort controller for timeout
  const abortController = new AbortController();
  const timeoutId = setTimeout(() => abortController.abort(), config.timeout);

  try {
    // TODO: Replace with official MCP protocol once available
    // This is a generic HTTP request structure
    const response = await fetch(config.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`,
        'X-MCP-Method': method,
      },
      body: JSON.stringify({
        method,
        params,
        // Add any required MCP protocol fields here
      }),
      signal: abortController.signal,
    });

    clearTimeout(timeoutId);
    const latencyMs = Date.now() - startTime;

    if (!response.ok) {
      throw new Error(`MCP request failed: ${response.status} ${response.statusText}`);
    }

    const result = await response.json();
    
    // TODO: Parse response according to official MCP schema
    const data = result.data || result;

    await logMCPCall(method, 'LIVE_MCP', latencyMs, true);

    return {
      source: 'LIVE_MCP',
      data: data as T,
      latencyMs,
    };

  } catch (error) {
    clearTimeout(timeoutId);
    const latencyMs = Date.now() - startTime;

    let errorMessage = 'Unknown error';
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        errorMessage = `Request timeout after ${config.timeout}ms`;
      } else {
        errorMessage = error.message;
      }
    }

    console.warn('[MCP] Request failed, falling back to seeded data:', errorMessage);
    await logMCPCall(method, 'SEEDED', latencyMs, false, errorMessage);

    return {
      source: 'SEEDED',
      data: fallbackData,
      latencyMs,
      error: errorMessage,
    };
  }
}

/**
 * Health check for MCP connection
 */
export async function checkMCPHealth(): Promise<{
  available: boolean;
  latencyMs?: number;
  error?: string;
}> {
  const config = getMCPConfig();

  if (!config.enabled) {
    return { available: false, error: 'MCP disabled' };
  }

  if (!config.endpoint || !config.apiKey) {
    return { available: false, error: 'Missing configuration' };
  }

  const startTime = Date.now();
  const abortController = new AbortController();
  const timeoutId = setTimeout(() => abortController.abort(), config.timeout);

  try {
    // TODO: Use official MCP health check endpoint once available
    const response = await fetch(`${config.endpoint}/health`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${config.apiKey}`,
      },
      signal: abortController.signal,
    });

    clearTimeout(timeoutId);
    const latencyMs = Date.now() - startTime;

    if (!response.ok) {
      return {
        available: false,
        latencyMs,
        error: `Health check failed: ${response.status}`,
      };
    }

    return {
      available: true,
      latencyMs,
    };

  } catch (error) {
    clearTimeout(timeoutId);
    const latencyMs = Date.now() - startTime;

    return {
      available: false,
      latencyMs,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
