import { describe, it, expect } from 'vitest';
import { parseRemoteProvider } from './remoteProviderApi';

describe('parseRemoteProvider', () => {
  it('parses GitHub HTTPS and SSH URLs', () => {
    expect(parseRemoteProvider('https://github.com/octocat/hello-world.git')).toEqual({
      type: 'github',
      host: 'github.com',
      owner: 'octocat',
      repo: 'hello-world',
      apiUrl: 'https://api.github.com',
    });

    expect(parseRemoteProvider('git@github.com:octocat/hello-world')).toEqual({
      type: 'github',
      host: 'github.com',
      owner: 'octocat',
      repo: 'hello-world',
      apiUrl: 'https://api.github.com',
    });
  });

  it('parses Bitbucket HTTPS and SSH URLs', () => {
    expect(parseRemoteProvider('https://bitbucket.org/team/project.git')).toEqual({
      type: 'bitbucket',
      host: 'bitbucket.org',
      owner: 'team',
      repo: 'project',
      apiUrl: 'https://api.bitbucket.org/2.0',
    });

    expect(parseRemoteProvider('git@bitbucket.org:team/project.git')).toEqual({
      type: 'bitbucket',
      host: 'bitbucket.org',
      owner: 'team',
      repo: 'project',
      apiUrl: 'https://api.bitbucket.org/2.0',
    });
  });

  it('parses GitLab cloud and self-hosted URLs', () => {
    expect(parseRemoteProvider('https://gitlab.com/my-org/flowgit.git')).toEqual({
      type: 'gitlab',
      host: 'gitlab.com',
      owner: 'my-org',
      repo: 'flowgit',
      apiUrl: 'https://gitlab.com/api/v4',
    });

    expect(parseRemoteProvider('git@gitlab.company.internal:core/app.git')).toEqual({
      type: 'gitlab',
      host: 'gitlab.company.internal',
      owner: 'core',
      repo: 'app',
      apiUrl: 'https://gitlab.company.internal/api/v4',
    });
  });

  it('returns custom provider for unknown git hosts and null for invalid/empty URLs', () => {
    expect(parseRemoteProvider('https://git.example.com/dev/repo.git')).toEqual({
      type: 'custom',
      host: 'git.example.com',
      owner: 'dev',
      repo: 'repo',
      apiUrl: 'https://git.example.com/api/v4',
    });

    expect(parseRemoteProvider('')).toBeNull();
    expect(parseRemoteProvider(null)).toBeNull();
    expect(parseRemoteProvider('not-a-valid-url')).toBeNull();
  });
});
