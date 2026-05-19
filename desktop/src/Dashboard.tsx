import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';

export default function Dashboard() {
  const [qrData, setQrData] = useState<{ ip: string; port: number } | null>(null);
  const [showQR, setShowQR] = useState(false);
  const [focusActive, setFocusActive] = useState(false);
  const [timeElapsed, setTimeElapsed] = useState(0);

  useEffect(() => {
    // @ts-ignore
    window.electronAPI.getQrData().then((data: any) => {
      setQrData(data);
    });

    // Get initial focus status
    // @ts-ignore
    window.electronAPI.getFocusStatus().then((status: any) => {
      setFocusActive(status.active);
      if (status.active && status.startTime) {
        setTimeElapsed(Math.floor((Date.now() - status.startTime) / 1000));
      }
    });
  }, []);

  // Update timer every second when focus is active
  useEffect(() => {
    if (!focusActive) {
      setTimeElapsed(0);
      return;
    }

    const interval = setInterval(() => {
      setTimeElapsed(prev => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [focusActive]);

  const handleStartFocus = () => {
    // @ts-ignore
    window.electronAPI.startFocus();
    setFocusActive(true);
    setTimeElapsed(0);
  };

  const handleStopFocus = () => {
    // @ts-ignore
    window.electronAPI.stopFocus();
    setFocusActive(false);
    setTimeElapsed(0);
  };

  const handleRestartFocus = () => {
    // @ts-ignore
    window.electronAPI.restartFocus();
    setFocusActive(true);
    setTimeElapsed(0);
  };

  const toggleQR = () => {
    setShowQR(!showQR);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 text-white p-8">
      <h1 className="text-3xl font-bold mb-6 text-purple-400">FocusSync</h1>
      
      {/* Timer Display */}
      <div className="mb-8 flex flex-col items-center gap-4">
        <div className="text-5xl font-mono font-bold text-purple-300">
          {formatTime(timeElapsed)}
        </div>
        
        <div className="flex gap-3">
          {!focusActive ? (
            <button
              onClick={handleStartFocus}
              className="px-6 py-3 bg-green-600 hover:bg-green-700 rounded-lg font-semibold transition-colors"
            >
              Start Focus
            </button>
          ) : (
            <button
              onClick={handleStopFocus}
              className="px-6 py-3 bg-red-600 hover:bg-red-700 rounded-lg font-semibold transition-colors"
            >
              Stop Focus
            </button>
          )}
          
          <button
            onClick={handleRestartFocus}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!focusActive}
          >
            Restart
          </button>
        </div>
      </div>

      {/* QR Code Toggle Button */}
      <button
        onClick={toggleQR}
        className="mb-6 px-6 py-3 bg-purple-600 hover:bg-purple-700 rounded-lg font-semibold transition-colors"
      >
        {showQR ? 'Hide QR Code' : 'Show QR Code'}
      </button>

      {/* QR Code Section */}
      {showQR && (
        <>
          <p className="mb-8 text-gray-300 text-center">
            Scan this QR code with the FocusSync Android App to connect your devices.
          </p>

          {qrData ? (
            <div className="bg-white p-4 rounded-xl shadow-lg">
              <QRCodeSVG 
                value={JSON.stringify(qrData)} 
                size={200}
                level="H"
              />
            </div>
          ) : (
            <div className="animate-pulse text-gray-400">Generating QR Code...</div>
          )}

          {qrData && (
            <div className="mt-8 text-sm text-gray-400 font-mono">
              IP: {qrData.ip}:{qrData.port}
            </div>
          )}
        </>
      )}
    </div>
  );
}
