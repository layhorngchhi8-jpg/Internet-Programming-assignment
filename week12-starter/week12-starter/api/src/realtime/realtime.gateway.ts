import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import type { JwtPayload } from '../auth/auth-user.js';

// What the server pushes to the browsers
export interface SeatsMessage {
  eventId: number;
  booked: number;
  capacity: number;
}
export interface Notification {
  text: string;
  eventId: number;
}

// One socket.io server on the same port as the API (ws://localhost:3000/socket.io).
// HTTP stays the way to change data; the socket only tells browsers that
// something changed, so they do not have to ask again and again (polling).
// CORS for the handshake is set in SocketIoAdapter (see setup.ts).
@WebSocketGateway()
export class RealtimeGateway implements OnGatewayConnection {
  @WebSocketServer() server: Server;
  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(private readonly jwt: JwtService) {}

  // Anyone may connect to see seat counts. A client that sends a valid token
  //   io(url, { auth: { token } })
  // also joins its own room, "user:<id>", for personal notifications.
  async handleConnection(client: Socket): Promise<void> {
    const token: unknown = client.handshake.auth?.token;
    if (typeof token !== 'string') return;
    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(token);
      await client.join(`user:${payload.sub}`);
    } catch {
      this.logger.warn(`Invalid socket token for client ${client.id}`);
    }
  }

  // To every connected browser: the list and the detail page update the count
  seatsChanged(message: SeatsMessage): void {
    this.server.emit('seats', message);
  }

  // Only to one user's browsers (all their tabs and devices)
  notify(userId: number, notification: Notification): void {
    this.server.to(`user:${userId}`).emit('notification', notification);
  }
}
