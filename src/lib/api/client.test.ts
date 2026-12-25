import { describe, it, expect } from 'vitest';
import { invokeWithTimeout, isTauri, CommandTimeoutError } from './client';

describe('API client invokeWithTimeout', () => {
  it('detects non-Tauri environment in Node/Vitest and rejects cleanly', async () => {
    expect(isTauri).toBe(false);
    await expect(invokeWithTimeout('get_repo_summary', { path: '/tmp' })).rejects.toThrow(
      "Cannot invoke Tauri command 'get_repo_summary' in web/mock environment",
    );
  });

  it('formats CommandTimeoutError with command name and timeout', () => {
    const err = new CommandTimeoutError('fetch_remote', 5000);
    expect(err.name).toBe('CommandTimeoutError');
    expect(err.message).toBe("Command 'fetch_remote' timed out after 5000ms");
  });
});
