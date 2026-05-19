import { useEffect, useState } from 'react';
import { Phone, PhoneOff, BellOff } from 'lucide-react';

export default function CallPopup() {
  const [callData, setCallData] = useState<{ name: string; number: string; type: string } | null>(null);

  useEffect(() => {
    // @ts-ignore
    if (window.electronAPI) {
      // @ts-ignore
      window.electronAPI.onIncomingCall((data: any) => {
        setCallData(data);
      });
    }
  }, []);

  const handleAction = (action: string) => {
    // @ts-ignore
    if (window.electronAPI) {
      // @ts-ignore
      window.electronAPI.sendCallAction(action);
    }
  };

  if (!callData) {
    return (
      <div className="draggable w-screen h-screen bg-black/80 backdrop-blur-xl rounded-2xl border border-white/20 text-white shadow-2xl flex items-center justify-center">
        <div className="animate-pulse">Waiting for call data...</div>
      </div>
    );
  }

  return (
    <div className="draggable w-screen h-screen bg-black/80 backdrop-blur-xl rounded-2xl border border-white/20 text-white shadow-2xl flex flex-col p-5 overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <span className="text-xs font-semibold tracking-wider text-red-400 uppercase">Incoming Call</span>
        </div>
        <span className="text-xs text-gray-400">{callData.type || 'Mobile'}</span>
      </div>

      <div className="flex-1 flex flex-col justify-center mb-6">
        <h2 className="text-xl font-medium truncate mb-1">{callData.name || 'Unknown Caller'}</h2>
        <p className="text-sm text-gray-400 font-mono">{callData.number || '+1 234 567 8900'}</p>
      </div>

      <div className="non-draggable grid grid-cols-3 gap-3">
        <button 
          onClick={() => handleAction('accept')}
          className="flex flex-col items-center justify-center p-2 rounded-xl bg-green-500/20 hover:bg-green-500/30 text-green-400 transition-colors"
        >
          <Phone size={20} className="mb-1" />
          <span className="text-[10px] uppercase tracking-wider font-semibold">Accept</span>
        </button>
        <button 
          onClick={() => handleAction('decline')}
          className="flex flex-col items-center justify-center p-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-400 transition-colors"
        >
          <PhoneOff size={20} className="mb-1" />
          <span className="text-[10px] uppercase tracking-wider font-semibold">Decline</span>
        </button>
        <button 
          onClick={() => handleAction('silent')}
          className="flex flex-col items-center justify-center p-2 rounded-xl bg-gray-500/20 hover:bg-gray-500/30 text-gray-400 transition-colors"
        >
          <BellOff size={20} className="mb-1" />
          <span className="text-[10px] uppercase tracking-wider font-semibold">Silent</span>
        </button>
      </div>
    </div>
  );
}
