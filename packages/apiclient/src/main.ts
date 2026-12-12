import type { MainModule } from '@boafodesk/contracts';

/**
 * The API client in main: forks api-host and api-spec-host, owns the
 * api-client session's certificate check, resolves variables and secrets,
 * and keeps collections, environments, history and spool files. Stream S2
 * fills it in.
 */
export const mainModule: MainModule = {
  id: 'apiclient',
  register() {},
};
