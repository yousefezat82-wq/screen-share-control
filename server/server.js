const express = require('express');
const WebSocket = require('ws');
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const robot = require('robotjs');
const screenshot = require('screenshot-desktop');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ═══════════════════════════════════════════════════════════════════════════════
// SELF-SIGNED CERTIFICATE GENERATION (for HTTPS/WSS)
// ═══════════════════════════════════════════════════════════════════════════════

const certDir = path.join(__dirname, 'certs');
const keyFile = path.join(certDir, 'key.pem');
const certFile = path.join(certDir, 'cert.pem');

if (!fs.existsSync(certDir)) {
  fs.mkdirSync(certDir, { recursive: true });
}

if (!fs.existsSync(keyFile) || !fs.existsSync(certFile)) {
  console.log('🔐 Generating self-signed SSL certificates...');
  const { execSync } = require('child_process');
  try {
    execSync(`openssl req -x509 -newkey rsa:2048 -keyout "${keyFile}" -out "${certFile}" -days 365 -nodes -subj "/CN=localhost"`);
    console.log('✅ Certificates generated successfully!');
  } catch (e) {
    console.warn('⚠️  Could not generate certificates. Using HTTP instead.');
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// SERVER SETUP
// ═══════════════════════════════════════════════════════════════════════════════

let server;
const USE_HTTPS = fs.existsSync(keyFile) && fs.existsSync(certFile);

if (USE_HTTPS) {
  const options = {
    key: fs.readFileSync(keyFile),
    cert: fs.readFileSync(certFile)
  };
  server = https.createServer(options, app);
  console.log('🔒 Using HTTPS/WSS (Secure)');
} else {
  server = http.createServer(app);
  console.log('⚠️  Using HTTP/WS (Not Secure)');
}

const PORT = 3000;
const wss = new WebSocket.Server({ server });

// ═══════════════════════════════════════════════════════════════════════════════
// SESSION MANAGEMENT
// ═══════════════════════════════════════════════════════════════════════════════

const sessions = new Map();
let sessionCounter = 1000;

function generateSessionId() {
  return String(sessionCounter++).padStart(6, '0');
}

// ═══════════════════════════════════════════════════════════════════════════════
// SCREEN CAPTURE
// ═══════════════════════════════════════════════════════════════════════════════

async function captureScreen() {
  try {
    const img = await screenshot({ format: 'png' });
    return img.toString('base64');
  } catch (e) {
    console.error('Screenshot error:', e.message);
    return null;
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// REMOTE CONTROL HANDLERS
// ═══════════════════════════════════════════════════════════════════════════════

function handleMouseMove(x, y) {
  try {
    robot.moveMouse(x, y);
  } catch (e) {
    console.error('Mouse move error:', e.message);
  }
}

function handleMouseClick(x, y, button = 'left') {
  try {
    robot.moveMouse(x, y);
    robot.mouseClick(button);
  } catch (e) {
    console.error('Mouse click error:', e.message);
  }
}

function handleKeyPress(key) {
  try {
    robot.keyTap(key);
  } catch (e) {
    console.error('Key press error:', e.message);
  }
}

function handleKeyTypeText(text) {
  try {
    robot.typeString(text);
  } catch (e) {
    console.error('Type text error:', e.message);
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// WEBSOCKET HANDLERS
// ═══════════════════════════════════════════════════════════════════════════════

wss.on('connection', (ws) => {
  console.log('📱 New WebSocket connection');
  
  let sessionId = null;
  let role = null; // 'host' or 'controller'
  let sessionPartner = null;

  ws.on('message', async (message) => {
    try {
      const data = JSON.parse(message);

      // ─── INITIALIZATION
      if (data.type === 'init-host') {
        sessionId = generateSessionId();
        role = 'host';
        sessions.set(sessionId, {
          hostWs: ws,
          controllerWs: null,
          sessionId: sessionId
        });
        ws.send(JSON.stringify({
          type: 'session-created',
          sessionId: sessionId,
          protocol: USE_HTTPS ? 'wss' : 'ws',
          host: 'localhost',
          port: PORT
        }));
        console.log(`🖥️  Host session created: ${sessionId}`);
      }

      // ─── JOIN SESSION
      else if (data.type === 'join-session') {
        const targetSessionId = data.sessionId;
        const session = sessions.get(targetSessionId);

        if (session && session.hostWs) {
          role = 'controller';
          sessionId = targetSessionId;
          session.controllerWs = ws;
          sessionPartner = session.hostWs;

          ws.send(JSON.stringify({ type: 'session-joined', success: true }));
          session.hostWs.send(JSON.stringify({ type: 'controller-connected' }));
          console.log(`🎮 Controller joined session: ${targetSessionId}`);
        } else {
          ws.send(JSON.stringify({ type: 'session-joined', success: false, error: 'Session not found' }));
        }
      }

      // ─── SCREEN CAPTURE REQUEST (from controller)
      else if (data.type === 'request-screenshot' && role === 'host') {
        const screenshot = await captureScreen();
        if (screenshot) {
          ws.send(JSON.stringify({
            type: 'screenshot',
            data: screenshot
          }));
        }
      }

      // ─── REMOTE CONTROL COMMANDS (from controller to host)
      else if (role === 'host' && sessionPartner) {
        if (data.type === 'mouse-move') {
          handleMouseMove(data.x, data.y);
        } else if (data.type === 'mouse-click') {
          handleMouseClick(data.x, data.y, data.button || 'left');
        } else if (data.type === 'key-press') {
          handleKeyPress(data.key);
        } else if (data.type === 'key-type') {
          handleKeyTypeText(data.text);
        }
      }

    } catch (e) {
      console.error('Message handling error:', e);
    }
  });

  ws.on('close', () => {
    if (sessionId && sessions.has(sessionId)) {
      const session = sessions.get(sessionId);
      if (role === 'host' && session.controllerWs) {
        session.controllerWs.send(JSON.stringify({ type: 'host-disconnected' }));
      } else if (role === 'controller' && session.hostWs) {
        session.hostWs.send(JSON.stringify({ type: 'controller-disconnected' }));
      }
      sessions.delete(sessionId);
      console.log(`❌ Session closed: ${sessionId}`);
    }
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error.message);
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// HTTP ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Screen Share & Remote Control</title>
      <style>
        body { font-family: Arial; margin: 40px; background: #0d1117; color: #e6edf3; }
        h1 { color: #e94560; }
        .info { background: #161b22; padding: 20px; border-radius: 10px; margin: 20px 0; border: 1px solid #30363d; }
        code { background: #21262d; padding: 10px; display: block; margin: 10px 0; border-radius: 5px; overflow: auto; }
        .status { color: #4ECDC4; font-weight: bold; }
      </style>
    </head>
    <body>
      <h1>🖥️ Screen Share & Remote Control Server</h1>
      <div class="info">
        <p><span class="status">✅ Server Running</span></p>
        <p><strong>Protocol:</strong> ${USE_HTTPS ? 'WSS (Secure)' : 'WS (Insecure)'}</p>
        <p><strong>Port:</strong> ${PORT}</p>
        <p><strong>URL:</strong> ${USE_HTTPS ? `wss://localhost:${PORT}` : `ws://localhost:${PORT}`}</p>
      </div>
      <div class="info">
        <h3>📝 How to Use:</h3>
        <ol>
          <li>Open <strong>Chrome Extension</strong> on Host Computer (gets Session ID)</li>
          <li>Open <strong>Web App</strong> on Controller Computer</li>
          <li>Enter Session ID in Web App</li>
          <li>Start sharing and controlling!</li>
        </ol>
      </div>
    </body>
    </html>
  `);
});

// ═══════════════════════════════════════════════════════════════════════════════
// START SERVER
// ═══════════════════════════════════════════════════════════════════════════════

server.listen(PORT, '0.0.0.0', () => {
  console.log(`
╔════════════════════════════════════════════╗
║   🖥️  SCREEN SHARE SERVER RUNNING         ║
╠════════════════════════════════════════════╣
║  Protocol: ${USE_HTTPS ? 'WSS (Secure) 🔒' : 'WS (HTTP)  ⚠️ '}       ║
║  Port: ${PORT}                               ║
║  URL: ${USE_HTTPS ? `wss://localhost:${PORT}` : `ws://localhost:${PORT}`}              ║
╚════════════════════════════════════════════╝
  `);
  console.log('💡 Note: Your laptop IP for LAN access:');
  const os = require('os');
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        console.log(`   ${name}: ${iface.address}`);
      }
    }
  }
});

module.exports = { server, wss };
