/**
 * Entry point of the api-host utility process, which sends API client
 * requests and fetches specs through Electron's net module. Main forks it
 * with the `api-client` session partition and talks to it over
 * process.parentPort. Messages: ./shared/api-host-protocol. Stream S1
 * replaces this placeholder, which only answers shutdown.
 */
import { apiHostRequestSchema } from './shared/api-host-protocol';

const port = process.parentPort;

port.on('message', (event: Electron.MessageEvent) => {
  const parsed = apiHostRequestSchema.safeParse(event.data);
  if (!parsed.success) {
    console.error('api-host: ignoring malformed request');
    return;
  }
  if (parsed.data.type === 'shutdown') process.exit(0);
});
