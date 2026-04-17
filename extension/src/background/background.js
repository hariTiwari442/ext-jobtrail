// Background service worker — handles context menu only
// Saving is done directly from content script via Supabase REST API

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "save-job",
    title: "💼 Save to JobTrail",
    contexts: ["page"],
  });

  // Inject content script into all already-open tabs so right-click works immediately
  chrome.tabs.query({}, (tabs) => {
    for (const tab of tabs) {
      if (
        !tab.url ||
        tab.url.startsWith("chrome://") ||
        tab.url.startsWith("chrome-extension://")
      )
        continue;
      chrome.scripting
        .executeScript({
          target: { tabId: tab.id },
          files: ["content.js"],
        })
        .catch(() => {}); // Silently ignore tabs that reject injection
    }
  });
});

// Right-click → tell content script to save the current page's job
async function triggerSave(tab) {
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "TRIGGER_SAVE" });
  } catch {
    // Content script not running — inject it first, then retry
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["content.js"],
      });
      await chrome.tabs.sendMessage(tab.id, { type: "TRIGGER_SAVE" });
    } catch {
      chrome.action.openPopup().catch(() => {});
    }
  }
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== "save-job") return;
  triggerSave(tab);
});

// Open dashboard from anywhere
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === "OPEN_DASHBOARD") {
    chrome.tabs.create({ url: chrome.runtime.getURL("dashboard.html") });
  }
  return false;
});
