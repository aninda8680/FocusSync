import { useEffect, useState, useRef } from 'react';
import { Play, Pause, RotateCcw, Timer as TimerIcon, Settings } from 'lucide-react';

export default function Timer() {
  const [seconds, setSeconds] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [mode, setMode] = useState<'stopwatch' | 'pomodoro'>('stopwatch');
  const [showSettings, setShowSettings] = useState(false);
  const [pomoDuration, setPomoDuration] = useState(25 * 60); // 25 minutes default
  const [editHours, setEditHours] = useState('00');
  const [editMinutes, setEditMinutes] = useState('25');
  const [editSeconds, setEditSeconds] = useState('00');
  const isDragging = useRef(false);
  const dragStartX = useRef(0);
  const windowStartX = useRef(0);

  useEffect(() => {
    if (isPaused) return;
    
    if (mode === 'stopwatch') {
      const interval = setInterval(() => {
        setSeconds(s => s + 1);
      }, 1000);
      return () => clearInterval(interval);
    } else {
      // Pomodoro countdown
      const interval = setInterval(() => {
        setSeconds(s => {
          if (s <= 0) {
            setIsPaused(true);
            return 0;
          }
          return s - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [isPaused, mode]);

  const formatTime = (totalSeconds: number) => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    
    if (h > 0) {
      return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const toggleMode = () => {
    const newMode = mode === 'stopwatch' ? 'pomodoro' : 'stopwatch';
    setMode(newMode);
    setIsPaused(true);
    if (newMode === 'pomodoro') {
      setSeconds(pomoDuration);
    } else {
      setSeconds(0);
    }
  };

  const handleReset = () => {
    if (mode === 'pomodoro') {
      setSeconds(pomoDuration);
    } else {
      setSeconds(0);
    }
    setIsPaused(true);
  };

  const handleSavePomoDuration = () => {
    const hours = parseInt(editHours) || 0;
    const minutes = parseInt(editMinutes) || 0;
    const secs = parseInt(editSeconds) || 0;
    const duration = (hours * 3600) + (minutes * 60) + secs;
    setPomoDuration(duration);
    setSeconds(duration);
    setShowSettings(false);
  };

  const handleOpenSettings = () => {
    const h = Math.floor(pomoDuration / 3600);
    const m = Math.floor((pomoDuration % 3600) / 60);
    const s = pomoDuration % 60;
    setEditHours(h.toString().padStart(2, '0'));
    setEditMinutes(m.toString().padStart(2, '0'));
    setEditSeconds(s.toString().padStart(2, '0'));
    setShowSettings(true);
  };

  const handleTimeInputChange = (value: string, setter: (val: string) => void, max: number) => {
    // Allow only digits
    const cleaned = value.replace(/\D/g, '');
    
    if (cleaned === '') {
      setter('');
      return;
    }
    
    const num = parseInt(cleaned);
    if (num <= max) {
      setter(cleaned);
    }
  };

  const handleTimeInputBlur = (value: string, setter: (val: string) => void) => {
    if (value === '') {
      setter('00');
    } else {
      setter(value.padStart(2, '0'));
    }
  };

  const handleMouseDown = async (e: React.MouseEvent) => {
    if (e.button !== 0) return; // Only left click
    isDragging.current = true;
    dragStartX.current = e.screenX;

    const pos = await (window as any).electronAPI?.getTimerPosition();
    if (pos) {
      windowStartX.current = pos.x;
    }
  };

  const handleMouseEnter = () => {
    (window as any).electronAPI?.setIgnoreMouseEvents(false);
  };

  const handleMouseLeave = () => {
    (window as any).electronAPI?.setIgnoreMouseEvents(true, { forward: true });
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.current) return;
      const deltaX = e.screenX - dragStartX.current;
      const newX = windowStartX.current + deltaX;
      (window as any).electronAPI?.moveTimerWindow(newX);
    };

    const handleMouseUp = () => {
      isDragging.current = false;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  return (
    <div className="w-screen h-screen flex items-start justify-center bg-transparent selection:bg-transparent overflow-hidden">
      <div 
        onMouseDown={handleMouseDown}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="flex items-center justify-center py-1 bg-black rounded-none rounded-b-[20px] shadow-[0_10px_30px_rgba(0,0,0,0.5)] cursor-grab active:cursor-grabbing relative overflow-hidden"
        style={{ width: showSettings ? '240px' : '200px', height: '42px', transition: 'width 0.3s ease' }}
      >
        {!showSettings ? (
          /* Timer View */
          <div className="flex items-center gap-3 w-full h-full justify-center">
            {/* Mode Toggle */}
            <button 
              onMouseDown={(e) => e.stopPropagation()}
              onClick={toggleMode}
              className="text-white/60 hover:text-white transition-colors p-1 rounded-full hover:bg-white/10"
              title={mode === 'stopwatch' ? 'Switch to Pomodoro' : 'Switch to Stopwatch'}
            >
              <TimerIcon size={14} />
            </button>

            {/* Controls */}
            <div className="flex items-center gap-2">
              <button 
                onMouseDown={(e) => e.stopPropagation()}
                onClick={() => setIsPaused(!isPaused)}
                className="text-white/60 hover:text-white transition-colors p-1 rounded-full hover:bg-white/10"
              >
                {isPaused ? <Play size={14} fill="currentColor" /> : <Pause size={14} fill="currentColor" />}
              </button>
              <button 
                onMouseDown={(e) => e.stopPropagation()}
                onClick={handleReset}
                className="text-white/60 hover:text-white transition-colors p-1 rounded-full hover:bg-white/10"
              >
                <RotateCcw size={14} />
              </button>
            </div>
            
            {/* Time Display */}
            <div className="text-lg font-medium tracking-widest text-white/95 pointer-events-none" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatTime(seconds)}
            </div>

            {/* Settings (only for Pomodoro) */}
            {mode === 'pomodoro' && (
              <button 
                onMouseDown={(e) => e.stopPropagation()}
                onClick={handleOpenSettings}
                className="text-white/60 hover:text-white transition-colors p-1 rounded-full hover:bg-white/10"
              >
                <Settings size={14} />
              </button>
            )}
          </div>
        ) : (
          /* Settings View */
          <div className="flex items-center gap-2 w-full h-full justify-center px-2">
            <input
              type="text"
              value={editHours}
              onChange={(e) => handleTimeInputChange(e.target.value, setEditHours, 23)}
              onBlur={(e) => handleTimeInputBlur(e.target.value, setEditHours)}
              onMouseDown={(e) => e.stopPropagation()}
              className="w-8 px-1 py-1 bg-white/10 text-white text-sm text-center rounded focus:outline-none focus:bg-white/20"
              maxLength={2}
              placeholder="00"
            />
            <span className="text-white/60 text-sm">:</span>
            <input
              type="text"
              value={editMinutes}
              onChange={(e) => handleTimeInputChange(e.target.value, setEditMinutes, 59)}
              onBlur={(e) => handleTimeInputBlur(e.target.value, setEditMinutes)}
              onMouseDown={(e) => e.stopPropagation()}
              className="w-8 px-1 py-1 bg-white/10 text-white text-sm text-center rounded focus:outline-none focus:bg-white/20"
              maxLength={2}
              placeholder="00"
            />
            <span className="text-white/60 text-sm">:</span>
            <input
              type="text"
              value={editSeconds}
              onChange={(e) => handleTimeInputChange(e.target.value, setEditSeconds, 59)}
              onBlur={(e) => handleTimeInputBlur(e.target.value, setEditSeconds)}
              onMouseDown={(e) => e.stopPropagation()}
              className="w-8 px-1 py-1 bg-white/10 text-white text-sm text-center rounded focus:outline-none focus:bg-white/20"
              maxLength={2}
              placeholder="00"
            />
            <button
              onMouseDown={(e) => e.stopPropagation()}
              onClick={handleSavePomoDuration}
              className="px-2 py-1 bg-cyan-500 hover:bg-cyan-600 text-white text-xs rounded transition-colors"
            >
              ✓
            </button>
            <button
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => setShowSettings(false)}
              className="text-white/60 hover:text-white text-xs"
            >
              ✕
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
