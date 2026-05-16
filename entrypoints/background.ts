import type { BgRequest } from '~/src/ai/messages';
import { resolveViaMapping } from '~/src/ai/mapping';
import { callGeneration } from '~/src/ai/provider';
import { getAiConfig } from '~/src/storage';

export default defineBackground(() => {
  console.log('[lazyfill] background ready');

  chrome.action.onClicked.addListener(async (tab) => {
    if (!tab.id) return;
    try {
      await chrome.tabs.sendMessage(tab.id, { type: 'lazyfill:open' });
    } catch (err) {
      console.warn('[lazyfill] content script not reachable on this tab', err);
    }
  });

  chrome.runtime.onMessage.addListener((message: BgRequest, _sender, sendResponse) => {
    if (message?.type === 'lazyfill:mapping') {
      (async () => {
        try {
          const data = await resolveViaMapping(message.payload);
          sendResponse({ ok: true, data });
        } catch (err) {
          sendResponse({
            ok: false,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      })();
      return true;
    }

    if (message?.type === 'lazyfill:generate') {
      (async () => {
        try {
          const config = await getAiConfig();
          if (!config?.api_key) {
            sendResponse({ ok: false, error: 'no_ai_config' });
            return;
          }
          const data = await callGeneration(message.payload, config);
          sendResponse({ ok: true, data });
        } catch (err) {
          sendResponse({
            ok: false,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      })();
      return true;
    }

    return false;
  });
});
