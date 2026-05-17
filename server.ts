import { Server } from 'socket.io';
import express from 'express';
import http from 'http';
import path from 'path';
import { createServer as createViteServer } from 'vite';

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
  },
});

const PORT = 3000;

interface Player {
  id: string;
  name: string;
  avatar: string;
  side?: number; // 0: Bottom, 1: Top, 2: Left, 3: Right
}

interface Room {
  id: string;
  players: Player[];
  status: 'waiting' | 'playing' | 'finished';
  maxPlayers: number;
  gameState: any;
}

const rooms: Map<string, Room> = new Map();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join_matchmaking', ({ name, avatar, mode }) => {
    const maxPlayers = mode === '4-player' ? 4 : 2;
    let room = Array.from(rooms.values()).find(
      (r) => r.status === 'waiting' && r.maxPlayers === maxPlayers && r.players.length < maxPlayers
    );

    if (!room) {
      const roomId = `room_${Math.random().toString(36).substring(2, 9)}`;
      room = {
        id: roomId,
        players: [],
        status: 'waiting',
        maxPlayers,
        gameState: null,
      };
      rooms.set(roomId, room);
    }

    const player: Player = { id: socket.id, name, avatar, side: room.players.length };
    room.players.push(player);
    socket.join(room.id);

    io.to(room.id).emit('room_update', room);

    if (room.players.length === room.maxPlayers) {
      room.status = 'playing';
      io.to(room.id).emit('game_start', room);
    }
  });

  socket.on('game_action', ({ roomId, action }) => {
    // Broadcast action to other players for sync
    // In a production app, we would validate physics here
    socket.to(roomId).emit('game_action', action);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    for (const [roomId, room] of rooms.entries()) {
      const playerIndex = room.players.findIndex((p) => p.id === socket.id);
      if (playerIndex !== -1) {
        room.players.splice(playerIndex, 1);
        if (room.players.length === 0) {
          rooms.delete(roomId);
        } else {
          io.to(roomId).emit('room_update', room);
        }
        break;
      }
    }
  });
});

async function start() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

start();
