import { OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: { origin: '*' } })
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
