import type { FillContext, FillResult } from './types';

/**
 * File inputs. Programmatic injection is unreliable across sites and a
 * potential security smell, so v1 routes every file field to the review
 * panel's ⚠ list with "Upload manually — saved to Downloads/<filename>".
 *
 * The download is triggered by the panel after it receives the unsupported
 * result; this keeps fill.ts pure and free of chrome.* calls.
 */
export async function fillFile(_ctx: FillContext): Promise<FillResult> {
  return { status: 'unsupported', reason: 'manual_upload_required' };
}
