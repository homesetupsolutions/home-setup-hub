import { describe, expect, test } from 'bun:test';
import { resolveAuthRoles } from './authRoles';

describe('authenticated roles', () => {
  test('an Admin is recognized only after the server role check completes', async () => {
    let complete;
    const adminCheck = new Promise((resolve) => { complete = resolve; });
    let settled = false;
    const pending = resolveAuthRoles((role) => role === 'admin' ? adminCheck : Promise.resolve(false));
    pending.then(() => { settled = true; });
    await Promise.resolve();
    expect(settled).toBe(false);
    complete?.(true);
    expect(await pending).toEqual({ isAdmin: true, isStaff: false });
  });

  test('a customer is not granted Admin access', async () => {
    expect(await resolveAuthRoles(async () => false)).toEqual({ isAdmin: false, isStaff: false });
  });

  test('a failed permission check does not grant access', async () => {
    await expect(resolveAuthRoles(async () => { throw new Error('Permission denied'); })).rejects.toThrow('Permission denied');
  });
});