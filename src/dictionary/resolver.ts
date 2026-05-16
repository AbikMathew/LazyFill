import type { Profile, SiteOverride } from '~/src/storage';
import type { FieldDescriptor } from '~/src/scanner/types';
import { matchAlias } from './aliases';
import { computeDerived } from './derived';
import type { AnyKey, DerivedKey } from './keys';

/**
 * Per-field resolution outcome:
 * - resolved: we know the value (atom from profile or derived computation).
 *   `key` and `value` are both set.
 * - missing: we identified the right atom but the profile has no value there.
 *   `key` is set; `value` is undefined.
 * - unresolved: dictionary couldn't identify the field — needs LLM mapping
 *   (Phase 6) or manual mapping by the user.
 */
export type FieldResolution =
  | { uid: string; status: 'resolved'; key: AnyKey; value: string }
  | { uid: string; status: 'missing'; key: AnyKey }
  | { uid: string; status: 'unresolved' };

export type ResolveOptions = {
  profile: Profile;
  override?: SiteOverride;
};

export function resolveField(
  descriptor: FieldDescriptor,
  opts: ResolveOptions,
): FieldResolution {
  // 1. Per-site override wins absolutely.
  const overrideKey = opts.override?.field_mappings?.[descriptor.signature];
  if (overrideKey) {
    return readKey(descriptor.uid, overrideKey as AnyKey, opts.profile);
  }

  // 2. Alias dictionary.
  if (descriptor.label) {
    const rule = matchAlias(descriptor.label, descriptor.type);
    if (rule) {
      return readKey(descriptor.uid, rule.key, opts.profile);
    }
  }

  return { uid: descriptor.uid, status: 'unresolved' };
}

export function resolveAll(
  descriptors: FieldDescriptor[],
  opts: ResolveOptions,
): FieldResolution[] {
  return descriptors.map((d) => resolveField(d, opts));
}

export function readKey(
  uid: string,
  key: AnyKey,
  profile: Profile,
): FieldResolution {
  if (isDerivedKey(key)) {
    const value = computeDerived(key, profile);
    return value !== undefined
      ? { uid, status: 'resolved', key, value }
      : { uid, status: 'missing', key };
  }

  const value = readPath(profile as unknown as Record<string, unknown>, key);
  if (value === undefined || value === null || value === '') {
    return { uid, status: 'missing', key };
  }
  return { uid, status: 'resolved', key, value: String(value) };
}

function isDerivedKey(key: AnyKey): key is DerivedKey {
  return key.startsWith('derived.');
}

function readPath(
  obj: Record<string, unknown>,
  path: string,
): unknown {
  const keys = path.split('.');
  let cursor: unknown = obj;
  for (const k of keys) {
    if (cursor === null || cursor === undefined || typeof cursor !== 'object') {
      return undefined;
    }
    cursor = (cursor as Record<string, unknown>)[k];
  }
  return cursor;
}
