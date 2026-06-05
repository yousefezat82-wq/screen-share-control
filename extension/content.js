// Content script for Screen Share Extension
console.log('Screen Share content script loaded');

window.addEventListener('message', (event) => {
  if (event.source !== window) return;

  if (event.data.type && event.data.type === 'SCREEN_SHARE_MESSAGE') {
    chrome.runtime.sendMessage(event.data);
  }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  window.postMessage({
    type: 'SCREEN_SHARE_RESPONSE',
    data: request
  }, '*');
});
