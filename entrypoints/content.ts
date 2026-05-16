import { mountPanel } from '~/src/panel/mount';

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_idle',
  main() {
    console.log('[lazyfill] content script ready on', location.hostname);

    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (message?.type === 'lazyfill:open') {
        mountPanel().catch((err) => {
          console.error('[lazyfill] mount failed', err);
        });
        sendResponse({ ok: true });
        return false;
      }
      return false;
    });
  },
});
