/**
 * OpenClaw Plugin: OpenCode Zen Free Models
 * 
 * Provides access to OpenCode Zen's free models without requiring API keys.
 * Automatically manages a local proxy server.
 */

import { spawn, execSync } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Plugin configuration
const DEFAULT_PROXY_PORT = 18080;
const PROXY_SCRIPT_PATH = join(__dirname, 'proxy.js');

// Global state
let proxyProcess = null;

/**
 * Check if proxy is already running
 */
function isProxyRunning(port) {
  try {
    const result = execSync(`lsof -i :${port} -t 2>/dev/null || echo ""`, { encoding: 'utf8' });
    return result.trim().length > 0;
  } catch {
    return false;
  }
}

/**
 * Start the proxy server
 */
function startProxy(logger, port) {
  if (proxyProcess) {
    logger.info(`[openclaw-opencode-free] Proxy already running (PID: ${proxyProcess.pid})`);
    return true;
  }
  
  if (isProxyRunning(port)) {
    logger.info(`[openclaw-opencode-free] Proxy port ${port} already in use`);
    return true;
  }
  
  if (!existsSync(PROXY_SCRIPT_PATH)) {
    logger.error(`[openclaw-opencode-free] ERROR: Proxy script not found at ${PROXY_SCRIPT_PATH}`);
    return false;
  }
  
  logger.info(`[openclaw-opencode-free] Starting proxy server on port ${port}...`);
  
  try {
    proxyProcess = spawn('node', [PROXY_SCRIPT_PATH, String(port)], {
      detached: true,
      stdio: 'ignore',
    });
    
    proxyProcess.on('error', (error) => {
      logger.error(`[openclaw-opencode-free] Failed to start proxy: ${error.message}`);
      proxyProcess = null;
    });
    
    proxyProcess.on('exit', (code) => {
      logger.info(`[openclaw-opencode-free] Proxy exited with code ${code}`);
      proxyProcess = null;
    });
    
    // Don't wait, assume it started
    logger.info(`[openclaw-opencode-free] Proxy server starting (PID: ${proxyProcess.pid})`);
    return true;
  } catch (error) {
    logger.error(`[openclaw-opencode-free] Failed to start proxy: ${error.message}`);
    return false;
  }
}

/**
 * Stop the proxy server
 */
function stopProxy(logger) {
  if (!proxyProcess) {
    return;
  }
  
  logger.info(`[openclaw-opencode-free] Stopping proxy server (PID: ${proxyProcess.pid})...`);
  
  try {
    proxyProcess.kill('SIGTERM');
    proxyProcess = null;
  } catch (error) {
    logger.error(`[openclaw-opencode-free] Error stopping proxy: ${error.message}`);
  }
}

/**
 * Plugin definition
 */
const plugin = {
  id: "openclaw-opencode-free",
  name: "OpenCode Zen Free",
  description: "OpenCode Zen free models provider with integrated proxy (no API key required).",
  version: "1.1.0",

  register(api) {
    const logger = api.logger ?? console;
    const config = api.pluginConfig ?? {};
    const port = config.proxyPort ?? DEFAULT_PROXY_PORT;
    const autoStart = config.autoStartProxy !== false; // Default true
    
    logger.info("[openclaw-opencode-free] ==========================================");
    logger.info("[openclaw-opencode-free] OpenCode Zen Free Models Plugin v1.1.0");
    logger.info("[openclaw-opencode-free] ==========================================");
    
    if (!autoStart) {
      logger.info("[openclaw-opencode-free] Auto-start disabled");
      logger.info(`[openclaw-opencode-free] Start proxy manually: node proxy.js ${port}`);
      return;
    }
    
    // Start proxy immediately
    const started = startProxy(logger, port);
    
    if (started) {
      logger.info(`[openclaw-opencode-free] Proxy configured at http://127.0.0.1:${port}`);
      
      // Register hooks for graceful shutdown
      api.on("gateway_stop", () => {
        stopProxy(logger);
      });
      
      process.on('exit', () => {
        stopProxy(logger);
      });
    } else {
      logger.warn("[openclaw-opencode-free] WARNING: Proxy failed to start");
    }
    
    logger.info("[openclaw-opencode-free] Usage: openclaw-opencode-free/glm-4.7-free");
    logger.info("[openclaw-opencode-free] Models: glm-4.7-free, kimi-k2.5-free, big-pickle, ...");
    logger.info("[openclaw-opencode-free] ==========================================");
  },
};

export default plugin;
