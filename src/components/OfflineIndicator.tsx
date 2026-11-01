import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const { isOnline } = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-amber-500/90 text-black px-4 py-1.5 text-xs font-medium flex items-center justify-center space-x-2 shadow-lg backdrop-blur-md animate-in slide-in-from-top duration-200">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline mode active • Local queue and cached app shell remain operational</span>
    </div>
  );
};
