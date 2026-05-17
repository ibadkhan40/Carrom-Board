import React, { useState, useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { Game } from './components/Game';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Users, User, ArrowLeft, Play, Crown, Star, Shield, Settings, ShoppingBag, MessageCircle } from 'lucide-react';
import { cn } from './lib/utils';

const SOCKET_URL = window.location.origin;

export default function App() {
  const [screen, setScreen] = useState<'home' | 'matchmaking' | 'game'>('home');
  const [mode, setMode] = useState<'2-player' | '4-player'>('2-player');
  const [socket, setSocket] = useState<Socket | null>(null);
  const [player, setPlayer] = useState({
    id: '',
    name: 'Player_' + Math.floor(Math.random() * 1000),
    avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${Math.random()}`,
    score: 0
  });
  const [room, setRoom] = useState<any>(null);

  useEffect(() => {
    const newSocket = io(SOCKET_URL);
    setSocket(newSocket);
    return () => { newSocket.disconnect(); };
  }, []);

  useEffect(() => {
    if (!socket) return;
    socket.on('room_update', (room) => setRoom(room));
    socket.on('game_start', (room) => {
      setRoom(room);
      setScreen('game');
    });
  }, [socket]);

  const startMatchmaking = (selectedMode: '2-player' | '4-player') => {
    setMode(selectedMode);
    setScreen('matchmaking');
    socket?.emit('join_matchmaking', { name: player.name, avatar: player.avatar, mode: selectedMode });
  };

  return (
    <div className="w-full h-screen bg-[#05070a] text-white overflow-hidden relative selection:bg-amber-500/30">
      {/* Background Ambient Glows */}
      <div className="absolute top-[-100px] left-[-100px] w-[500px] h-[500px] bg-blue-900/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-100px] right-[-100px] w-[500px] h-[500px] bg-amber-900/10 rounded-full blur-[140px] pointer-events-none" />
      
      <AnimatePresence mode="wait">
        {screen === 'home' && (
          <motion.div 
            key="home"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="relative z-10 w-full h-full flex flex-col p-8"
          >
            {/* Header */}
            <div className="w-full flex justify-between items-center mb-16">
              <div className="flex items-center space-x-4">
                <div className="glass p-2 px-6 rounded-full flex items-center space-x-4 group cursor-pointer hover:bg-white/20 transition-all">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-600 flex items-center justify-center text-[10px] font-black text-black shadow-[0_0_15px_rgba(245,158,11,0.4)]">AV</div>
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">Master</span>
                    <span className="text-sm font-black tracking-wide leading-none">{player.name}</span>
                  </div>
                </div>
              </div>
              
              <div className="flex gap-4">
                <div className="glass-dark px-6 py-3 rounded-2xl flex flex-col items-center">
                    <span className="text-[9px] text-amber-500 uppercase tracking-[0.2em] font-black">Coins</span>
                    <span className="text-xl font-mono font-bold text-white leading-none">1,240</span>
                </div>
                <button className="glass p-4 rounded-xl hover:bg-white/20 transition-colors">
                    <Settings className="w-5 h-5 text-white/80" />
                </button>
              </div>
            </div>

            {/* Logo Section */}
            <div className="flex-1 flex flex-col items-center justify-center">
                <motion.div 
                    animate={{ y: [0, -8, 0] }}
                    transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                    className="relative mb-6"
                >
                    <div className="absolute inset-0 bg-amber-500/10 blur-[80px] rounded-full" />
                    <img src="/src/assets/images/carrom_king_logo_1779020206509.png" alt="Logo" className="w-56 h-56 relative drop-shadow-[0_20px_50px_rgba(0,0,0,0.5)] border-none" referrerPolicy="no-referrer" />
                </motion.div>
                <h1 className="text-7xl font-black italic tracking-tighter bg-gradient-to-b from-white via-white to-white/40 bg-clip-text text-transparent mb-1">
                    CARROM KING
                </h1>
                <div className="flex items-center gap-4 mb-16">
                  <div className="h-px w-8 bg-amber-500/30" />
                  <p className="text-amber-500 font-bold tracking-[0.6em] text-[10px] uppercase">Royal Indoor Arena</p>
                  <div className="h-px w-8 bg-amber-500/30" />
                </div>

                {/* Modes */}
                <div className="grid grid-cols-2 gap-8 w-full max-w-2xl px-4">
                    <ModeCard 
                        title="Quick Match" 
                        subtitle="2 Players Rank" 
                        icon={<Users className="w-8 h-8" />}
                        onClick={() => startMatchmaking('2-player')}
                        color="blue"
                    />
                    <ModeCard 
                        title="Arena Battle" 
                        subtitle="4 Players Squad" 
                        icon={<Users className="w-8 h-8" />}
                        onClick={() => startMatchmaking('4-player')}
                        highlight
                        color="amber"
                    />
                </div>
            </div>

            {/* Footer Label */}
            <div className="flex justify-between items-center mt-12 pb-2">
                <div className="flex gap-8">
                  <NavBtn icon={<Trophy />} label="Ranking" />
                  <NavBtn icon={<ShoppingBag />} label="Shop" />
                  <NavBtn icon={<Star />} label="Missions" />
                </div>
                <div className="text-[10px] opacity-30 uppercase tracking-[0.5em] font-bold">
                  Season 04 • High Stakes Table
                </div>
            </div>
          </motion.div>
        )}

        {screen === 'matchmaking' && (
           <motion.div 
            key="matchmaking"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full h-full flex flex-col items-center justify-center p-8 bg-[#050510]"
           >
                <div className="relative mb-12">
                    <div className="w-48 h-48 rounded-full border-2 border-white/5 animate-ping absolute inset-0" />
                    <div className="w-48 h-48 rounded-full border-2 border-blue-500/20 animate-pulse absolute inset-0" style={{ animationDelay: '500ms' }} />
                    <div className="w-48 h-48 rounded-full bg-gradient-to-b from-blue-500/20 to-transparent flex items-center justify-center relative border border-white/10 overflow-hidden">
                        <img src={player.avatar} alt="Me" className="w-32 h-32 rounded-full relative z-10" referrerPolicy="no-referrer" />
                    </div>
                </div>

                <h2 className="text-3xl font-black mb-2 tracking-tight">FINDING ARENA...</h2>
                <div className="flex gap-2 mb-8">
                   {[...Array(4)].map((_, i) => (
                       <motion.div 
                        key={i}
                        animate={{ scale: [1, 1.5, 1], opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.2 }}
                        className="w-2 h-2 rounded-full bg-blue-500"
                       />
                   ))}
                </div>

                <div className="bg-white/5 border border-white/10 rounded-2xl p-6 w-full max-w-sm">
                    <div className="text-xs text-center font-bold text-white/40 uppercase mb-4 tracking-widest">Players Joined</div>
                    <div className="flex justify-center gap-4">
                        {room?.players.map((p: any) => (
                            <motion.div 
                                initial={{ scale: 0 }} 
                                animate={{ scale: 1 }} 
                                key={p.id} 
                                className="w-12 h-12 rounded-full border-2 border-green-500 bg-white/10 overflow-hidden"
                            >
                                <img src={p.avatar} alt="P" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            </motion.div>
                        )) || (
                            <div className="w-12 h-12 rounded-full border-2 border-white/10 border-dashed animate-pulse" />
                        )}
                        {[...Array((mode === '4-player' ? 4 : 2) - (room?.players.length || 0))].map((_, i) => (
                             <div key={i} className="w-12 h-12 rounded-full border-2 border-white/10 border-dashed" />
                        ))}
                    </div>
                </div>

                <button 
                    onClick={() => setScreen('home')}
                    className="mt-12 flex items-center gap-2 text-white/40 hover:text-white transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                    <span className="text-xs font-bold uppercase tracking-widest">Cancel Matchmaking</span>
                </button>
           </motion.div>
        )}

        {screen === 'game' && room && (
          <motion.div 
            key="game"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full h-full"
          >
            <Game 
                player={player} 
                isMultiplayer={true} 
                roomId={room.id}
                socket={socket}
                onExit={() => {
                    socket?.emit('leave_room');
                    setScreen('home');
                }} 
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ModeCard({ title, subtitle, icon, onClick, highlight = false, color = 'blue' }: any) {
    const colorClasses: any = {
        blue: "hover:border-blue-500/50 from-blue-500/10",
        amber: "hover:border-amber-500/50 from-amber-500/10"
    };
    const accentClasses: any = {
        blue: "bg-blue-500 text-blue-500",
        amber: "bg-amber-500 text-amber-500"
    };

    return (
        <motion.button
            whileHover={{ scale: 1.02, y: -5 }}
            whileTap={{ scale: 0.98 }}
            onClick={onClick}
            className={cn(
                "group relative bg-gradient-to-br to-transparent border border-white/10 overflow-hidden p-8 rounded-[2.5rem] text-left transition-all backdrop-blur-md shadow-2xl",
                colorClasses[color]
            )}
        >
            <div className={cn("mb-6 w-16 h-16 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110", accentClasses[color], "bg-opacity-20")}>
                {React.cloneElement(icon, { className: cn("w-8 h-8", accentClasses[color].split(' ')[1]) })}
            </div>
            <h3 className="text-2xl font-black mb-1">{title}</h3>
            <p className="text-xs font-bold text-white/40 uppercase tracking-widest leading-none">{subtitle}</p>
            
            {highlight && (
                <div className="absolute top-6 right-6 bg-gradient-to-r from-amber-500 to-orange-600 text-white text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest shadow-lg shadow-amber-500/20">
                    Hot Mode
                </div>
            )}
        </motion.button>
    );
}

function NavBtn({ icon, label }: any) {
    return (
        <button className="flex items-center gap-3 group px-4 py-2 rounded-xl hover:bg-white/5 transition-all">
            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center transition-all group-hover:bg-white/10 group-hover:border-white/20">
                {React.cloneElement(icon, { className: "w-5 h-5 text-white/40 group-hover:text-amber-400" })}
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest text-white/30 group-hover:text-white transition-colors">{label}</span>
        </button>
    );
}
