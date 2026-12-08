/**
 * Tests for MCP Client Adapter
 */

import { mcpRequest, checkMCPHealth, getMCPConfig, getMCPLogs } from '../lib/mcp/client';

// Mock environment variables
const originalEnv = process.env;

beforeEach(() => {
  jest.resetModules();
  process.env = { ...originalEnv };
  // Clear fetch mock
  global.fetch = jest.fn();
});

afterEach(() => {
  process.env = originalEnv;
  jest.restoreAllMocks();
});

describe('getMCPConfig', () => {
  it('should read MCP configuration from environment', () => {
    process.env.MCP_ENABLED = 'true';
    process.env.MCP_ENDPOINT = 'https://api.swiggy.com/mcp';
    process.env.MCP_API_KEY = 'test-key';
    process.env.MCP_TIMEOUT = '3000';

    const config = getMCPConfig();

    expect(config.enabled).toBe(true);
    expect(config.endpoint).toBe('https://api.swiggy.com/mcp');
    expect(config.apiKey).toBe('test-key');
    expect(config.timeout).toBe(3000);
  });

  it('should default to 5000ms timeout', () => {
    process.env.MCP_ENABLED = 'false';
    
    const config = getMCPConfig();

    expect(config.timeout).toBe(5000);
  });

  it('should handle MCP disabled', () => {
    process.env.MCP_ENABLED = 'false';

    const config = getMCPConfig();

    expect(config.enabled).toBe(false);
  });
});

describe('mcpRequest', () => {
  const fallbackData = { test: 'data' };

  it('should return seeded data when MCP is disabled', async () => {
    process.env.MCP_ENABLED = 'false';

    const result = await mcpRequest('test.method', { param: 'value' }, fallbackData);

    expect(result.source).toBe('SEEDED');
    expect(result.data).toEqual(fallbackData);
    expect(result.latencyMs).toBe(0);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('should return seeded data when MCP config is incomplete', async () => {
    process.env.MCP_ENABLED = 'true';
    process.env.MCP_ENDPOINT = '';
    process.env.MCP_API_KEY = '';

    const result = await mcpRequest('test.method', { param: 'value' }, fallbackData);

    expect(result.source).toBe('SEEDED');
    expect(result.data).toEqual(fallbackData);
    expect(result.error).toContain('Missing configuration');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('should make successful MCP request', async () => {
    process.env.MCP_ENABLED = 'true';
    process.env.MCP_ENDPOINT = 'https://api.swiggy.com/mcp';
    process.env.MCP_API_KEY = 'test-key';

    const mockResponse = { data: { result: 'success' } };
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockResponse,
    });

    const result = await mcpRequest('test.method', { param: 'value' }, fallbackData);

    expect(result.source).toBe('LIVE_MCP');
    expect(result.data).toEqual(mockResponse.data);
    expect(result.latencyMs).toBeGreaterThanOrEqual(0);
    expect(result.error).toBeUndefined();

    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.swiggy.com/mcp',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Authorization': 'Bearer test-key',
          'X-MCP-Method': 'test.method',
        }),
      })
    );
  });

  it('should fallback to seeded data on HTTP error', async () => {
    process.env.MCP_ENABLED = 'true';
    process.env.MCP_ENDPOINT = 'https://api.swiggy.com/mcp';
    process.env.MCP_API_KEY = 'test-key';

    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
    });

    const result = await mcpRequest('test.method', { param: 'value' }, fallbackData);

    expect(result.source).toBe('SEEDED');
    expect(result.data).toEqual(fallbackData);
    expect(result.error).toContain('500');
  });

  it('should fallback to seeded data on network error', async () => {
    process.env.MCP_ENABLED = 'true';
    process.env.MCP_ENDPOINT = 'https://api.swiggy.com/mcp';
    process.env.MCP_API_KEY = 'test-key';

    (global.fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

    const result = await mcpRequest('test.method', { param: 'value' }, fallbackData);

    expect(result.source).toBe('SEEDED');
    expect(result.data).toEqual(fallbackData);
    expect(result.error).toBe('Network error');
  });

  it('should timeout and fallback after configured timeout', async () => {
    process.env.MCP_ENABLED = 'true';
    process.env.MCP_ENDPOINT = 'https://api.swiggy.com/mcp';
    process.env.MCP_API_KEY = 'test-key';
    process.env.MCP_TIMEOUT = '100'; // 100ms timeout

    // Mock a request that respects abort signal
    (global.fetch as jest.Mock).mockImplementation((url, options) => {
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => resolve({
          ok: true,
          json: async () => ({ data: 'slow response' })
        }), 200);
        
        // Listen for abort signal
        if (options.signal) {
          options.signal.addEventListener('abort', () => {
            clearTimeout(timer);
            reject(new DOMException('Request aborted', 'AbortError'));
          });
        }
      });
    });

    const result = await mcpRequest('test.method', { param: 'value' }, fallbackData);

    expect(result.source).toBe('SEEDED');
    expect(result.data).toEqual(fallbackData);
    expect(result.error).toContain('timeout');
  }, 10000); // Increase test timeout
});

describe('checkMCPHealth', () => {
  it('should return unavailable when MCP is disabled', async () => {
    process.env.MCP_ENABLED = 'false';

    const health = await checkMCPHealth();

    expect(health.available).toBe(false);
    expect(health.error).toBe('MCP disabled');
  });

  it('should return unavailable when config is missing', async () => {
    process.env.MCP_ENABLED = 'true';
    process.env.MCP_ENDPOINT = '';

    const health = await checkMCPHealth();

    expect(health.available).toBe(false);
    expect(health.error).toContain('Missing configuration');
  });

  it('should return available on successful health check', async () => {
    process.env.MCP_ENABLED = 'true';
    process.env.MCP_ENDPOINT = 'https://api.swiggy.com/mcp';
    process.env.MCP_API_KEY = 'test-key';

    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 200,
    });

    const health = await checkMCPHealth();

    expect(health.available).toBe(true);
    expect(health.latencyMs).toBeGreaterThanOrEqual(0);
    expect(health.error).toBeUndefined();
  });

  it('should return unavailable on health check failure', async () => {
    process.env.MCP_ENABLED = 'true';
    process.env.MCP_ENDPOINT = 'https://api.swiggy.com/mcp';
    process.env.MCP_API_KEY = 'test-key';

    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 503,
    });

    const health = await checkMCPHealth();

    expect(health.available).toBe(false);
    expect(health.error).toContain('503');
  });
});

describe('getMCPLogs', () => {
  it('should return copy of MCP logs', () => {
    const logs = getMCPLogs();

    expect(Array.isArray(logs)).toBe(true);
    // Should be empty initially or contain previous test logs
  });
});
