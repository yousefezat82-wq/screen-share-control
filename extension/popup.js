let ws = null;
let isSharing = false;
let sessionId = null;

const startBtn = document.getElementById('start-btn');
const stopBtn = document.getElementById('stop-btn');
const statusContainer = document.getElementById('status-container');
const loadingContainer = document.getElementById('loading-container');
const errorContainer = document.getElementById('error-container');
const errorMessage = document.getElementById('error-message');
const sessionContainer = document.getElementById('session-container');
const sessionIdEl = document.getElementById('session-id');
const hostInput = document.getElementById('host-input');
const portInput = document.getElementById('port-input');
const protocolSelect = document.getElementById('protocol-select');
const infoSection = document.getElementById('info-section');

// Load saved settings
chrome.storage.local.get(['host', 'port', 'protocol'], (result) => {
  if (result.host) hostInput.value = result.host;
  if (result.port) portInput.value = result.port;
  if (result.protocol) protocolSelect.value = result.protocol;
});

function saveSettings() {
  chrome.storage.local.set({
    host: hostInput.value,
    port: portInput.value,
    protocol: protocolSelect.value
  });
}

function connectToServer() {
  const protocol = protocolSelect.value;
  const host = hostInput.value || 'localhost';
  const port = portInput.value || '3000';
  const url = `${protocol}://${host}:${port}`;

  showLoading();

  ws = new WebSocket(url);

  ws.onopen = () => {
    console.log('Connected to server');
    ws.send(JSON.stringify({ type: 'init-host' }));
    saveSettings();
  };

  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    
    if (data.type === 'session-created') {
      sessionId = data.sessionId;
      sessionIdEl.textContent = sessionId;
      sessionContainer.style.display = 'block';
      statusContainer.style.display = 'block';
      loadingContainer.style.display = 'none';
      errorContainer.style.display = 'none';
      infoSection.style.display = 'block';
      isSharing = true;
      startBtn.style.display = 'none';
      stopBtn.style.display = 'block';
      startScreenCapture();
    } else if (data.type === 'controller-connected') {
      console.log('Controller connected!');
    } else if (data.type === 'controller-disconnected') {
      console.log('Controller disconnected');
    }
  };

  ws.onerror = (error) => {
    console.error('WebSocket error:', error);
    showError('Failed to connect to server. Check your settings.');
    isSharing = false;
    startBtn.style.display = 'block';
    stopBtn.style.display = 'none';
  };

  ws.onclose = () => {
    console.log('Disconnected from server');
    isSharing = false;
    sessionContainer.style.display = 'none';
    statusContainer.style.display = 'none';
    infoSection.style.display = 'none';
    startBtn.style.display = 'block';
    stopBtn.style.display = 'none';
  };
}

function startScreenCapture() {
  // Request screen capture from Chrome
  chrome.desktopCapture.chooseDesktopMedia(
    ['screen'],
    (streamId) => {
      if (!streamId) {
        showError('Screen capture denied');
        return;
      }

      // Capture screen periodically and send to server
      const captureInterval = setInterval(() => {
        if (!isSharing || !ws || ws.readyState !== WebSocket.OPEN) {
          clearInterval(captureInterval);
          return;
        }

        chrome.tabs.captureVisibleTab(null, { format: 'png' }, (screenshotUrl) => {
          if (screenshotUrl && ws && ws.readyState === WebSocket.OPEN) {
            // In production, use screen capture API
            // For now, send a placeholder
            ws.send(JSON.stringify({
              type: 'screenshot-update',
              timestamp: Date.now()
            }));
          }
        });
      }, 1000); // Send every 1 second
    }
  );
}

function showLoading() {
  loadingContainer.style.display = 'block';
  errorContainer.style.display = 'none';
  sessionContainer.style.display = 'none';
  statusContainer.style.display = 'none';
  infoSection.style.display = 'none';
}

function showError(msg) {
  errorMessage.textContent = '❌ ' + msg;
  errorContainer.style.display = 'block';
  loadingContainer.style.display = 'none';
  sessionContainer.style.display = 'none';
  statusContainer.style.display = 'none';
  infoSection.style.display = 'none';
}

startBtn.addEventListener('click', () => {
  if (!isSharing) {
    connectToServer();
  }
});

stopBtn.addEventListener('click', () => {
  if (ws) {
    ws.close();
  }
  isSharing = false;
  sessionContainer.style.display = 'none';
  statusContainer.style.display = 'none';
  infoSection.style.display = 'none';
  startBtn.style.display = 'block';
  stopBtn.style.display = 'none';
  sessionIdEl.textContent = 'WAITING...';
});

sessionIdEl.addEventListener('click', () => {
  navigator.clipboard.writeText(sessionId);
  alert('Session ID copied to clipboard!');
});
