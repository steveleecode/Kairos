// Background service worker: capture token from auth success redirect
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url && changeInfo.url.includes('/auth/success')) {
    try {
      const url = new URL(changeInfo.url);
      const token = url.searchParams.get('token');
      if (token) {
        chrome.storage.local.set({ token });
        try {
          // prefetch userinfo so popup can show it immediately
          fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: 'Bearer ' + token }
          })
            .then((r) => r.json())
            .then((u) => chrome.storage.local.set({ email: u?.email || null }))
            .finally(() => chrome.tabs.remove(tabId));
        } catch (err) {
          chrome.tabs.remove(tabId);
        }
      }
    } catch (err) {
      // ignore malformed urls
    }
  }
});
