chrome.runtime.onInstalled.addListener(() => {
  console.log('Screen Share Extension installed');
  chrome.storage.local.get(null, (items) => {
    if (!items.host) {
      chrome.storage.local.set({
        host: 'localhost',
        port: '3000',
        protocol: 'ws'
      });
    }
  });
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getSettings') {
    chrome.storage.local.get(['host', 'port', 'protocol'], (result) => {
      sendResponse(result);
    });
    return true;
  }
});
