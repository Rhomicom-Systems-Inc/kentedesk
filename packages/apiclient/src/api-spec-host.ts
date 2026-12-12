/**
 * Entry point of an api-spec-host utility process. Main forks one per spec
 * parse job and kills it when the job ends or runs too long. It has no
 * network and reads no files. Messages: ./shared/spec-host-protocol. Stream
 * S1 replaces this placeholder, which ignores every request.
 */
import { specHostRequestSchema } from './shared/spec-host-protocol';

const port = process.parentPort;

port.on('message', (event: Electron.MessageEvent) => {
  if (!specHostRequestSchema.safeParse(event.data).success) {
    console.error('api-spec-host: ignoring malformed request');
  }
});
