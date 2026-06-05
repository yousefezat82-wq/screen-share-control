# 🖥️ Screen Share & Remote Control

Secure screen sharing and remote control application for Windows and macOS. Control your computer remotely with encrypted WebSocket connections.

## ⚠️ Legal Notice

**This application should only be used on devices you own or have explicit permission to access.** Unauthorized access to computer systems is illegal. Use responsibly.

---

## 🎯 Features

- ✅ **Live Screen Sharing** — Stream your desktop in real-time
- ✅ **Remote Mouse Control** — Full mouse movement and click control
- ✅ **Keyboard Control** — Type and send commands remotely
- ✅ **Encrypted Connection** — WSS (WebSocket Secure) with self-signed certificates
- ✅ **LAN Optimized** — Works perfectly on local networks
- ✅ **Cross-Platform** — Windows, macOS, and Linux support
- ✅ **No Cloud Dependency** — Server runs locally on your machine

---

## 📋 Requirements

- **Node.js v20+** ([Download](https://nodejs.org))
- **Chrome/Chromium Browser** (for Chrome Extension)
- **Windows/macOS/Linux**

---

## 🚀 Quick Start

### 1️⃣ Start the Server

**On Laptop A (Host - Screen Sharing):**

```bash
cd screen-share-control/server
npm install
npm start
```

You'll see:
```
╔════════════════════════════════════════════╗
║   🖥️  SCREEN SHARE SERVER RUNNING         ║
╠════════════════════════════════════════════╣
║  Protocol: WSS (Secure) 🔒                 ║
║  Port: 3000                                 ║
║  URL: wss://localhost:3000                 ║
╚════════════════════════════════════════════╝
```

**Note your IP address from the output** (you'll need it for the other computer)

---

### 2️⃣ Install Chrome Extension

**On Laptop A (Host):**

1. Open Chrome → `chrome://extensions/`
2. Enable **Developer mode** (top right)
3. Click **"Load unpacked"**
4. Select the `screen-share-control/extension` folder
5. Extension appears in your toolbar

---

### 3️⃣ Start Screen Sharing

1. Click the **Screen Share** extension icon
2. Click **"🚀 Start Sharing"**
3. Select your screen when prompted
4. Copy the **Session ID** (6-digit number)

---

### 4️⃣ Open Web App (Controller)

**On Laptop B (Controller - Remote Control):**

1. Open any browser (Chrome, Safari, Firefox, Edge)
2. Go to: `http://LAPTOP_A_IP:3000`
   - Replace `LAPTOP_A_IP` with the IP from step 1
   - Example: `http://192.168.1.100:3000`

Or use the Web App directly:
- Copy `screen-share-control/web-app/index.html` to your Desktop
- Open it in your browser

---

### 5️⃣ Connect

1. Paste the **Session ID** in the Web App
2. Click **"Join"**
3. Your screen appears!
4. Move mouse, click, and type to control

---

## 🔧 Configuration

### Change Server Settings

**For Security (WSS):**

The server automatically generates SSL certificates on first run. No configuration needed.

**To use HTTP (less secure):**

Edit `server/server.js` → remove certificate generation code

### Custom Port

Edit `server/server.js`:
```javascript
const PORT = 3000; // Change this
```

### For Different Network

If on different WiFi networks, you need:

1. Port forwarding on router
2. Or use a VPN
3. Or rent a cloud server

---

## 🎮 Usage Guide

### Mouse Control

- **Move**: Move your mouse over the screen
- **Click**: Single click or right-click
- **Double Click**: Click quick buttons

### Keyboard Control

- Type normally to send text
- Use quick keys for special commands:
  - ESC, TAB, ENTER, SPACE
  - BACKSPACE, DELETE, arrow keys
  - HOME, END

### Disconnect

Click **"Disconnect"** button on controller or close server

---

## 🔐 Security

### What's Encrypted?

✅ **WSS Connection** — All data encrypted with self-signed SSL  
✅ **Session IDs** — 6-digit codes (easy to share)  
✅ **Local Network** — No internet exposure required  

### Risks

⚠️ Self-signed certificates (browser will warn you - that's normal)  
⚠️ No user authentication (session ID is only security)  
⚠️ Must use on trusted networks only  

### Best Practices

- ✅ Only use on your own network
- ✅ Don't share session ID with untrusted people
- ✅ Close server when not in use
- ✅ Use on LAN (local network) only

---

## 🐛 Troubleshooting

### Server won't start

```bash
# Check Node.js version
node --version  # Should be v20+

# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
npm start
```

### Can't find server from other computer

```bash
# Find your IP address
ipconfig getifaddr en0  # macOS
ipconfig              # Windows
ip addr show          # Linux

# Try with full IP
http://YOUR_IP:3000
```

### Screen capture not working

- Chrome needs `desktopCapture` permission
- Accept the screenshot prompt
- Check if extension is enabled

### Mouse/Keyboard not responding

- Check WebSocket connection status
- Refresh the web app
- Restart server

### Certificate errors

- This is normal with self-signed certs
- Click "Advanced" → "Proceed anyway"
- Or disable certificate verification

---

## 📁 Project Structure

```
screen-share-control/
├── server/                  # Node.js WebSocket server
│   ├── server.js           # Main server logic
│   ├── package.json        # Dependencies
│   └── certs/              # Auto-generated SSL certificates
├── extension/              # Chrome Extension
│   ├── manifest.json       # Extension configuration
│   ├── popup.html          # UI for host
│   ├── popup.js            # Host logic
│   ├── background.js       # Background service worker
│   └── content.js          # Content script
├── web-app/                # Web-based controller
│   └── index.html          # Complete web app
└── README.md               # This file
```

---

## 🚀 Advanced Usage

### Use Specific IP

Edit `extension/popup.html`:
```javascript
hostInput.value = "192.168.1.100";  // Your laptop IP
```

### Disable Encryption (HTTP)

Edit `server/server.js` → change protocol from WSS to WS

### Increase Screenshot Quality

Edit `server/server.js` → adjust screenshot resolution

### Auto-Start Server

Create a `.bat` file (Windows):
```batch
@echo off
cd path\to\screen-share-control\server
npm start
pause
```

Create a `.sh` file (macOS/Linux):
```bash
#!/bin/bash
cd ~/path/to/screen-share-control/server
npm start
```

---

## 📊 Performance Tips

- Laptop A: Close other programs
- Laptop B: Reduce browser zoom for better performance
- Use 2.4GHz WiFi (faster than 5GHz for this use case)
- Screenshots every 500ms (adjust in server.js)

---

## ❓ FAQ

**Q: Is this legal to use?**  
A: Yes, if both devices are yours or you have permission. Never use on someone else's computer without consent.

**Q: Can I use this over the internet?**  
A: Not recommended. Best on local network. Requires port forwarding or VPN for internet use.

**Q: Why do I get certificate warnings?**  
A: Self-signed certificates are normal. Click proceed. For production, use real certificates.

**Q: Can I share multiple screens?**  
A: Currently one-to-one only. Edit `server.js` to support multiple.

**Q: What about latency?**  
A: LAN is ~50ms. Internet is ~200-500ms depending on connection.

**Q: Can I record the screen?**  
A: Not built-in, but you can use OBS while connected.

---

## 🆘 Support

For issues, check:
1. Server console output
2. Browser developer console (F12)
3. Network tab in developer tools
4. Ensure both computers are on same WiFi

---

## 📝 License

MIT License - Use freely for personal use

---

## ⚡ Version History

**v1.0** - Initial release
- Screen sharing
- Remote control
- WSS encryption
- Chrome Extension
- Web controller

---

**Happy controlling! 🎮**
