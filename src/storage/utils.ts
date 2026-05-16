// Immutable deep-set by dot path. Unknown-typed; callers use it through the
// section editors where the shape is known. Keys with dots in them are not
// supported.

export function setAt<T>(obj: T, path: string, value: unknown): T {
  const keys = path.split('.');
  const clone = structuredClone(obj) as Record<string, unknown>;
  let cursor: Record<string, unknown> = clone;
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i]!;
    const next = cursor[key];
    if (next === undefined || next === null || typeof next !== 'object') {
      cursor[key] = {};
    }
    cursor = cursor[key] as Record<string, unknown>;
  }
  cursor[keys[keys.length - 1]!] = value;
  return clone as T;
}

export function isProfileSeeded(profile: {
  identity: { first_name: string; last_name: string };
  contact: { email: string };
}): boolean {
  return Boolean(
    profile.identity.first_name.trim() ||
      profile.identity.last_name.trim() ||
      profile.contact.email.trim(),
  );
}
