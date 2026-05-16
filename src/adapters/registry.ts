import { ASHBY_ADAPTER } from './ashby';
import { GENERIC_ADAPTER } from './generic';
import { GREENHOUSE_ADAPTER } from './greenhouse';
import { LEVER_ADAPTER } from './lever';
import type { Adapter } from './types';

// Order matters — first match wins. Specific adapters first; generic is
// always last because it matches everything.
const ADAPTERS: Adapter[] = [
  GREENHOUSE_ADAPTER,
  LEVER_ADAPTER,
  ASHBY_ADAPTER,
  GENERIC_ADAPTER,
];

export function pickAdapter(
  url: URL = new URL(location.href),
  doc: Document = document,
): Adapter {
  for (const adapter of ADAPTERS) {
    if (adapter.matches(url, doc)) return adapter;
  }
  return GENERIC_ADAPTER;
}

export function adapterById(id: Adapter['id']): Adapter | undefined {
  return ADAPTERS.find((a) => a.id === id);
}
