import { type INestApplication } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import type { Namespace, Server, ServerOptions } from 'socket.io';

type CreateArgs = ServerOptions & { namespace?: string; server?: Server };

/** socket.io adapter that pins CORS to the configured web origin. */
export class WsIoAdapter extends IoAdapter {
  constructor(
    app: INestApplication,
    private readonly origin: string,
  ) {
    super(app);
  }

  override create(port: number, options?: CreateArgs): Server | Namespace {
    // The spread widens `path` to optional again; the socket.io ServerOptions
    // type requires it, so the merged object is re-narrowed on the way in.
    return super.create(port, { ...options, cors: { origin: this.origin, credentials: true } } as CreateArgs);
  }
}
