import { describe, it, expect, vi, afterEach } from 'vitest';
import { parseGitHubRemote, fetchGitHubPullRequests } from './githubApi';

describe('parseGitHubRemote', () => {
  it('parses HTTPS and SSH GitHub URLs', () => {
    expect(parseGitHubRemote('https://github.com/flowgit/app.git')).toEqual({
      owner: 'flowgit',
      repo: 'app',
    });
    expect(parseGitHubRemote('git@github.com:flowgit/app.git')).toEqual({
      owner: 'flowgit',
      repo: 'app',
    });
  });

  it('returns null for non-GitHub or empty URLs', () => {
    expect(parseGitHubRemote(undefined)).toBeNull();
    expect(parseGitHubRemote('https://gitlab.com/flowgit/app.git')).toBeNull();
  });
});

describe('fetchGitHubPullRequests', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('fetches pull requests with authorization header when token is provided', async () => {
    const mockPrs = [{ id: 1, number: 42, title: 'feat: test' }];
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => mockPrs,
    }));
    vi.stubGlobal('fetch', fetchMock);

    const prs = await fetchGitHubPullRequests('flowgit', 'app', 'ghp_secret', 'open');
    expect(prs).toEqual(mockPrs);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain('/repos/flowgit/app/pulls?state=open');
    expect((init.headers as Record<string, string>)['Authorization']).toBe('Bearer ghp_secret');
  });

  it('throws descriptive error when API responds with non-ok status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        headers: new Headers(),
        text: async () => 'Not Found',
      }))
    );

    await expect(fetchGitHubPullRequests('flowgit', 'missing', 'tok', 'open')).rejects.toThrow(
      /Not Found|404/
    );
  });
});
