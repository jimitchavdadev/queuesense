import { OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: { origin: ['http://localhost:4103', 'http://127.0.0.1:4103'] } })
export class QueueGateway implements OnGatewayConnection {
  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    client.emit('queue:connected', { connectedAt: new Date().toISOString() });
  }

  broadcastUpdate(event: string, payload: unknown) {
    this.server?.emit(event, payload);
  }
}
