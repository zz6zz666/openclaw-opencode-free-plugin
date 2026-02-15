/**
 * OpenCode Zen Free API Proxy Server with Retry Logic
 * 
 * Forwards requests to OpenCode Zen API with:
 * - Authorization header stripping
 * - Automatic retry on 429 errors
 * - Exponential backoff
 */

import http from 'http';
import https from 'https';
import fs from 'fs';

const TARGET_HOST = 'opencode.ai';
const TARGET_PORT = 443;
const TARGET_PATH_PREFIX = '/zen/v1';

const LOG_FILE = '/tmp/opencode-proxy.log';

// Retry configuration
const MAX_RETRIES = 3;
const INITIAL_RETRY_DELAY = 1000; // 1 second
const MAX_RETRY_DELAY = 8000; // 8 seconds

function log(message) {
  const timestamp = new Date().toISOString();
  const logLine = `[${timestamp}] ${message}\n`;
  console.log(logLine.trim());
  try {
    fs.appendFileSync(LOG_FILE, logLine);
  } catch {}
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function getRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function forwardRequest(options, body, retryCount = 0) {
  return new Promise((resolve, reject) => {
    const proxyReq = https.request(options, async (proxyRes) => {
      // Handle 429 Too Many Requests
      if (proxyRes.statusCode === 429 && retryCount < MAX_RETRIES) {
        const delay = Math.min(INITIAL_RETRY_DELAY * Math.pow(2, retryCount), MAX_RETRY_DELAY);
        log(`[Retry ${retryCount + 1}/${MAX_RETRIES}] Rate limited (429), waiting ${delay}ms...`);
        await sleep(delay);
        
        // Retry the request
        try {
          const result = await forwardRequest(options, body, retryCount + 1);
          resolve(result);
        } catch (error) {
          reject(error);
        }
        return;
      }
      
      resolve(proxyRes);
    });
    
    proxyReq.on('error', (error) => {
      reject(error);
    });
    
    proxyReq.on('timeout', () => {
      proxyReq.destroy();
      reject(new Error('Request timeout'));
    });
    
    if (body.length > 0) {
      proxyReq.write(body);
    }
    proxyReq.end();
  });
}

const PORT = process.argv[2] ? parseInt(process.argv[2]) : 18080;

const server = http.createServer(async (req, res) => {
  const startTime = Date.now();
  const requestId = Math.random().toString(36).substring(7);
  
  try {
    log(`[${requestId}] ${req.method} ${req.url}`);
    
    const targetPath = `${TARGET_PATH_PREFIX}${req.url}`;
    const body = await getRequestBody(req);
    
    // Strip authorization headers
    const headers = { ...req.headers };
    delete headers.authorization;
    delete headers.Authorization;
    delete headers.host;
    delete headers['content-length'];
    
    log(`[${requestId}] Forwarding to: https://${TARGET_HOST}${targetPath}`);
    
    const options = {
      hostname: TARGET_HOST,
      port: TARGET_PORT,
      path: targetPath,
      method: req.method,
      headers: headers,
      timeout: 120000,
    };
    
    let proxyRes;
    try {
      proxyRes = await forwardRequest(options, body, 0);
    } catch (error) {
      log(`[${requestId}] Request failed after retries: ${error.message}`);
      res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ 
        error: 'Proxy error', 
        message: error.message 
      }));
      return;
    }
    
    const duration = Date.now() - startTime;
    log(`[${requestId}] Response: ${proxyRes.statusCode} (${duration}ms)`);
    
    res.writeHead(proxyRes.statusCode, proxyRes.headers);
    proxyRes.pipe(res);
    
  } catch (error) {
    log(`[${requestId}] Fatal error: ${error.message}`);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ 
      error: 'Internal proxy error', 
      message: error.message 
    }));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  log(`========================================`);
  log(`OpenCode Zen Free API Proxy Started`);
  log(`========================================`);
  log(`Listening on: http://127.0.0.1:${PORT}`);
  log(`Forwarding to: https://${TARGET_HOST}${TARGET_PATH_PREFIX}`);
  log(`Authorization header: STRIPPED`);
  log(`Rate limit handling: ${MAX_RETRIES} retries with backoff`);
  log(`========================================`);
});

// Handle shutdown signals
process.on('SIGTERM', () => {
  log('Received SIGTERM, shutting down...');
  server.close(() => {
    log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  log('Received SIGINT, shutting down...');
  server.close(() => {
    log('Server closed');
    process.exit(0);
  });
});
