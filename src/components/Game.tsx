import React, { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Users, User, ArrowLeft, Send, Zap, Crown, Settings, MessageSquare, Heart, Shield } from 'lucide-react';
import { cn, GAME_CONSTANTS } from '@/src/lib/utils';
import { Player } from '@/src/types';

// Asset paths (using generated ones or placeholders)
const ASSETS = {
  BOARD: '/src/assets/images/carrom_board_texture_1779020228100.png',
  STRIKER: '/src/assets/images/premium_striker_texture_1779020252964.png',
  LOGO: '/src/assets/images/carrom_king_logo_1779020206509.png',
};

interface GameProps {
  player: Player;
  isMultiplayer: boolean;
  onExit: () => void;
  socket?: any;
  roomId?: string;
}

export const Game: React.FC<GameProps> = ({ player, isMultiplayer, onExit, socket, roomId }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Matter.Engine | null>(null);
  const renderRef = useRef<Matter.Render | null>(null);
  const strikerRef = useRef<Matter.Body | null>(null);

  const [gameState, setGameState] = useState<'aiming' | 'moving' | 'calculating'>('aiming');
  const [pullBack, setPullBack] = useState<number>(0);
  const [aimAngle, setAimAngle] = useState<number>(0);
  const [strikerPos, setStrikerPos] = useState<number>(0.5);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [turn, setTurn] = useState<number>(0); // 0 = Player, 1 = Opponent/AI
  const [isAiTurn, setIsAiTurn] = useState(false);

  const BOARD_SIZE = 560; // Adjusted for sleek design layout
  const STRIKER_LINE_Y = 460;

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    const engine = Matter.Engine.create({ gravity: { x: 0, y: 0 } });
    engineRef.current = engine;

    const render = Matter.Render.create({
      canvas: canvasRef.current,
      engine: engine,
      options: {
        width: BOARD_SIZE,
        height: BOARD_SIZE,
        background: 'transparent',
        wireframes: false,
      },
    });
    renderRef.current = render;

    const thickness = 100;
    const walls = [
      Matter.Bodies.rectangle(BOARD_SIZE / 2, -thickness / 2, BOARD_SIZE, thickness, { isStatic: true, restitution: GAME_CONSTANTS.BOUNCE }),
      Matter.Bodies.rectangle(BOARD_SIZE / 2, BOARD_SIZE + thickness / 2, BOARD_SIZE, thickness, { isStatic: true, restitution: GAME_CONSTANTS.BOUNCE }),
      Matter.Bodies.rectangle(-thickness / 2, BOARD_SIZE / 2, thickness, BOARD_SIZE, { isStatic: true, restitution: GAME_CONSTANTS.BOUNCE }),
      Matter.Bodies.rectangle(BOARD_SIZE + thickness / 2, BOARD_SIZE / 2, thickness, BOARD_SIZE, { isStatic: true, restitution: GAME_CONSTANTS.BOUNCE }),
    ];

    const center = { x: BOARD_SIZE / 2, y: BOARD_SIZE / 2 };
    const coins: Matter.Body[] = [];
    
    // Queen
    coins.push(Matter.Bodies.circle(center.x, center.y, GAME_CONSTANTS.COIN_RADIUS, {
      restitution: 0.8, friction: 0.02,
      render: { fillStyle: '#db2777', strokeStyle: '#f472b6', lineWidth: 2 }
    }));

    // Patterns
    for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI * 2) / 6;
        const dist = GAME_CONSTANTS.COIN_RADIUS * 2.2;
        coins.push(Matter.Bodies.circle(center.x + Math.cos(angle) * dist, center.y + Math.sin(angle) * dist, GAME_CONSTANTS.COIN_RADIUS, {
            restitution: 0.8, friction: 0.02, render: { fillStyle: i % 2 === 0 ? '#FFFFFF' : '#1A1A1A' }
        }));
    }

    const striker = Matter.Bodies.circle(center.x, STRIKER_LINE_Y, GAME_CONSTANTS.STRIKER_RADIUS, {
      restitution: 0.6, friction: 0.03,
      render: { 
        fillStyle: '#22d3ee', 
        strokeStyle: '#FFF', 
        lineWidth: 3,
      }
    });
    strikerRef.current = striker;

    Matter.Composite.add(engine.world, [...walls, ...coins, striker]);
    Matter.Render.run(render);
    const runner = Matter.Runner.create();
    Matter.Runner.run(runner, engine);

    Matter.Events.on(engine, 'afterUpdate', () => {
      const bodies = Matter.Composite.allBodies(engine.world);
      bodies.forEach(body => {
        if (body.isStatic) return;

        const pockets = [{x:0, y:0}, {x:BOARD_SIZE, y:0}, {x:0, y:BOARD_SIZE}, {x:BOARD_SIZE, y:BOARD_SIZE}];
        pockets.forEach(p => {
          const dist = Matter.Vector.magnitude(Matter.Vector.sub(body.position, p));
          if (dist < GAME_CONSTANTS.POCKET_RADIUS) {
            if (body === strikerRef.current) {
                resetStriker();
            } else {
                Matter.Composite.remove(engine.world, body);
                setScore(s => s + 20);
            }
          }
        });

        if (Matter.Vector.magnitude(body.velocity) < GAME_CONSTANTS.MIN_SPEED) {
            Matter.Body.setVelocity(body, { x: 0, y: 0 });
        }
      });
      
      const isStopped = bodies.every(b => Matter.Vector.magnitude(b.velocity) < 0.1);
      if (gameState === 'moving' && isStopped) {
          setGameState('aiming');
          setTurn(t => t === 0 ? 1 : 0);
          resetStriker();
      }
    });

    return () => {
      Matter.Render.stop(render);
      Matter.Engine.clear(engine);
    };
  }, []);

  const resetStriker = () => {
      if (strikerRef.current) {
          const x = 50 + (strikerPos * (BOARD_SIZE - 100));
          Matter.Body.setPosition(strikerRef.current, { x, y: STRIKER_LINE_Y });
          Matter.Body.setVelocity(strikerRef.current, { x: 0, y: 0 });
      }
  };

  const handleFire = () => {
      if (gameState !== 'aiming' || !strikerRef.current) return;
      const power = pullBack * 0.15;
      const velocity = { x: Math.sin(aimAngle) * power, y: -Math.cos(aimAngle) * power };
      Matter.Body.setVelocity(strikerRef.current, velocity);
      setGameState('moving');
      setPullBack(0);
      if (isMultiplayer && socket) socket.emit('game_action', { roomId, action: { type: 'fire', velocity, strikerPos } });
  };

  const handleAiTurn = () => {
    if (gameState !== 'aiming' || !strikerRef.current || !engineRef.current) return;
    const bodies = Matter.Composite.allBodies(engineRef.current.world);
    const coins = bodies.filter(b => !b.isStatic && b !== strikerRef.current);
    if (coins.length > 0) {
        const target = coins[Math.floor(Math.random() * coins.length)];
        const dx = target.position.x - (BOARD_SIZE * 0.5);
        const dy = target.position.y - STRIKER_LINE_Y;
        setStrikerPos(0.5);
        setAimAngle(Math.atan2(dx, -dy));
        setPullBack(70);
        setTimeout(handleFire, 1000);
    }
  };

  useEffect(() => {
    if (!isMultiplayer && turn === 1) {
        setIsAiTurn(true);
        setTimeout(handleAiTurn, 2000);
    } else {
        setIsAiTurn(false);
    }
  }, [turn]);

  return (
    <div className="relative w-full h-full bg-[#05070a] flex flex-col items-center justify-between p-6 overflow-hidden font-sans text-white">
      {/* Ambient Glows */}
      <div className="absolute top-[-100px] left-[-100px] w-[400px] h-[400px] bg-blue-900/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-100px] right-[-100px] w-[400px] h-[400px] bg-amber-900/10 rounded-full blur-[120px] pointer-events-none" />
      
      {/* Header */}
      <div className="w-full flex justify-between items-center z-10">
        <div className="flex items-center space-x-4">
          <div className="glass p-2 px-4 rounded-full flex items-center space-x-3">
             <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-600 flex items-center justify-center text-[10px] font-bold text-black">KING</div>
             <span className="text-xs font-bold tracking-widest uppercase opacity-70">Carrom King Arena</span>
          </div>
        </div>
        <div className="glass-dark px-10 py-3 rounded-2xl flex flex-col items-center shadow-2xl">
          <span className="text-[10px] text-amber-500 uppercase tracking-[0.3em] font-black">Match Timer</span>
          <span className="text-2xl font-mono font-bold tabular-nums text-white">08:42</span>
        </div>
        <div className="flex space-x-3">
          <div onClick={onExit} className="glass p-3 rounded-xl hover:bg-white/20 cursor-pointer transition-colors">
            <ArrowLeft className="w-5 h-5 text-white/80" />
          </div>
          <div className="glass p-3 rounded-xl hover:bg-white/20 cursor-pointer transition-colors">
            <Settings className="w-5 h-5 text-white/80" />
          </div>
        </div>
      </div>

      {/* Main Game Area */}
      <div className="flex-1 w-full flex items-center justify-between mt-4 gap-8">
        
        {/* Left Stats */}
        <div className="flex flex-col space-y-48 w-48">
            <PlayerCard 
                name="Opponent" 
                lvl="42" 
                points={120} 
                color="amber" 
                isActive={turn === 1} 
                avatar="https://api.dicebear.com/7.x/avataaars/svg?seed=opp"
            />
            <PlayerCard 
                name={player.name} 
                lvl="12" 
                points={score} 
                color="blue" 
                isActive={turn === 0} 
                avatar={player.avatar}
                isMe
            />
        </div>

        {/* Board */}
        <div className="relative group" ref={containerRef}>
          <div className="absolute inset-0 -m-[16px] border-[16px] border-[#1a110b] rounded-[2.5rem] shadow-[0_0_100px_rgba(0,0,0,0.8)] pointer-events-none z-10" />
          <canvas 
            ref={canvasRef} 
            width={BOARD_SIZE} 
            height={BOARD_SIZE} 
            className="rounded-3xl relative overflow-hidden bg-[#2a1b12]" 
            style={{ backgroundImage: `url(${ASSETS.BOARD})`, backgroundSize: 'cover' }}
          />

          {/* Aim UI */}
          {gameState === 'aiming' && turn === 0 && !isAiTurn && strikerRef.current && (
             <div className="absolute inset-0 z-20 pointer-events-none">
                <div 
                    className="absolute w-1 bg-gradient-to-t from-cyan-400/80 to-transparent origin-bottom" 
                    style={{ 
                        left: strikerRef.current.position.x, 
                        top: strikerRef.current.position.y,
                        transform: `translate(-50%, -100%) rotate(${aimAngle}rad)`, 
                        height: 60 + pullBack 
                    }} 
                />
             </div>
          )}

          {/* Interaction Layer */}
          <div 
            className="absolute inset-0 z-30 cursor-crosshair" 
            onMouseMove={(e) => {
                if (gameState !== 'aiming' || isAiTurn) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const dx = (e.clientX - rect.left) - (strikerRef.current?.position.x || 0);
                const dy = (e.clientY - rect.top) - (strikerRef.current?.position.y || 0);
                setAimAngle(Math.atan2(dx, -dy));
            }}
            onMouseDown={(e) => {
                if (gameState !== 'aiming' || isAiTurn) return;
                const startY = e.clientY;
                const onMove = (me: MouseEvent) => setPullBack(Math.min(150, Math.max(0, me.clientY - startY)));
                const onUp = () => {
                    window.removeEventListener('mousemove', onMove);
                    window.removeEventListener('mouseup', onUp);
                    handleFire();
                };
                window.addEventListener('mousemove', onMove);
                window.addEventListener('mouseup', onUp);
            }}
          />
        </div>

        {/* Right Stats & Power */}
        <div className="flex flex-col items-end space-y-24 w-48">
            <div className="glass p-4 rounded-l-2xl border-r-4 border-purple-500 w-full shadow-2xl">
                <div className="flex flex-row-reverse items-center space-x-reverse space-x-3 mb-2">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-700 to-purple-900 border border-white/20" />
                    <div className="text-right">
                        <p className="text-xs font-bold uppercase tracking-tight text-purple-400">Master_X</p>
                        <p className="text-[10px] text-gray-500 font-bold uppercase">LVL 31</p>
                    </div>
                </div>
                <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full w-1/4 bg-purple-500" />
                </div>
            </div>

            {/* Power Meter */}
            <div className="w-12 h-64 bg-black/60 rounded-full border border-white/10 p-1.5 relative shadow-inner">
                <motion.div 
                    initial={{ height: 0 }}
                    animate={{ height: `${(pullBack / 150) * 100}%` }}
                    className="absolute bottom-1.5 left-1.5 right-1.5 bg-gradient-to-t from-red-600 via-yellow-400 to-green-500 rounded-full" 
                />
                <span className="absolute -right-20 top-1/2 -rotate-90 uppercase text-[9px] tracking-[0.3em] font-black text-white/30 whitespace-nowrap">Striker Power</span>
            </div>

            <div className="glass p-4 rounded-l-2xl border-r-4 border-green-500 w-full shadow-2xl">
                 <div className="flex flex-row-reverse items-center space-x-reverse space-x-3 mb-2">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-700 to-green-900 border border-white/20" />
                    <div className="text-right">
                        <p className="text-xs font-bold uppercase tracking-tight text-green-400">Phantom</p>
                        <p className="text-[10px] text-gray-500 font-bold uppercase">LVL 19</p>
                    </div>
                </div>
                <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full w-1/2 bg-green-500" />
                </div>
            </div>
        </div>
      </div>

      {/* Footer Controls */}
      <div className="w-full flex items-center justify-between mt-6 px-4">
        <div className="flex space-x-3">
          <EmojiBtn emoji="🔥" />
          <EmojiBtn emoji="😂" />
          <EmojiBtn emoji="💪" />
        </div>

        {/* Striker Slider */}
        <div className="w-1/2 glass-dark p-4 rounded-full flex items-center px-8 relative shadow-2xl">
          <div className="w-full h-1 bg-white/10 rounded-full" />
          <div 
            className="absolute h-8 w-8 bg-blue-500 rounded-full shadow-[0_0_20px_rgba(59,130,246,0.6)] border-2 border-white cursor-pointer transition-all hover:scale-110 active:scale-95" 
            style={{ left: `calc(${8 + (strikerPos * 84)}%)` }}
            onMouseDown={(e) => {
                const rect = e.currentTarget.parentElement?.getBoundingClientRect();
                const onMove = (me: MouseEvent) => {
                    if (rect) {
                        const nextPos = Math.min(1, Math.max(0, (me.clientX - rect.left - 48) / (rect.width - 96)));
                        setStrikerPos(nextPos);
                        resetStriker();
                    }
                };
                const onUp = () => {
                    window.removeEventListener('mousemove', onMove);
                    window.removeEventListener('mouseup', onUp);
                };
                window.addEventListener('mousemove', onMove);
                window.addEventListener('mouseup', onUp);
            }}
          />
          <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[9px] uppercase tracking-[0.4em] text-blue-400 font-black">Position Striker</span>
        </div>

        <motion.button 
            whileTap={{ scale: 0.95 }}
            className="w-40 h-14 bg-gradient-to-r from-amber-500 to-orange-600 rounded-2xl flex items-center justify-center font-black tracking-[0.2em] shadow-[0_0_30px_rgba(245,158,11,0.2)] border border-white/10 uppercase text-xs"
        >
            Flick!
        </motion.button>
      </div>

      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[7px] opacity-20 uppercase tracking-[0.6em] font-black pointer-events-none">
        Royal Indoor Arena • Premium Multiplayer • High Stakes
      </div>
    </div>
  );
};

function PlayerCard({ name, lvl, points, color, isActive, avatar, isMe }: any) {
    const accentColor = color === 'amber' ? 'amber' : 'blue';
    const borderClass = color === 'amber' ? 'border-amber-500' : 'border-blue-500';
    const textClass = color === 'amber' ? 'text-amber-500' : 'text-blue-500';

    return (
        <div className={cn(
            "glass p-4 rounded-r-2xl border-l-[6px] transition-all duration-500 relative",
            borderClass,
            isActive ? "bg-white/10 ring-2 ring-white/10 -translate-x-2" : "opacity-60"
        )}>
            {isActive && (
                <div className={cn("absolute -top-6 left-0 text-[9px] font-black uppercase tracking-[0.3em] italic", textClass)}>
                    {isMe ? "Your Turn" : "Thinking..."}
                </div>
            )}
            <div className="flex items-center space-x-3 mb-2">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-gray-700 to-gray-900 border border-white/20 overflow-hidden shadow-lg">
                    <img src={avatar} alt="Avatar" className="w-full h-full object-cover" />
                </div>
                <div>
                    <p className="text-xs font-black tracking-tight">{name}</p>
                    <p className="text-[9px] text-white/30 font-bold uppercase tracking-widest">LVL {lvl}</p>
                </div>
            </div>
            <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                <div className={cn("h-full w-2/3", color === 'amber' ? 'bg-amber-500' : 'bg-blue-500')}></div>
            </div>
            <p className={cn("text-right text-[10px] mt-2 font-black tracking-widest uppercase", textClass)}>Points: {points}</p>
        </div>
    );
}

function EmojiBtn({ emoji }: any) {
    return (
        <button className="w-14 h-14 glass rounded-2xl flex items-center justify-center text-2xl hover:bg-white/20 hover:-translate-y-1 transition-all active:scale-90">
            {emoji}
        </button>
    );
}

function ControlBtn({ icon, color = 'white' }: any) {
    return (
        <button className="w-16 h-16 rounded-[1.5rem] bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-all hover:-translate-y-1">
            {React.cloneElement(icon, { className: cn("w-6 h-6", color === 'pink' ? 'text-pink-500' : 'text-white/60') })}
        </button>
    );
}
