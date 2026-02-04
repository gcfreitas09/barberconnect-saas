import React, { useEffect } from 'react';
import { Icons } from '../constants';

interface ToastProps {
  message: string;
  type: 'success' | 'error';
  onClose: () => void;
  duration?: number;
}

export const Toast: React.FC<ToastProps> = ({ message, type, onClose, duration = 3000 }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const bgColor = type === 'success' ? 'bg-green-900/90 border-green-700' : 'bg-red-900/90 border-red-700';
  const textColor = type === 'success' ? 'text-green-200' : 'text-red-200';
  const iconColor = type === 'success' ? 'text-green-500' : 'text-red-500';

  return (
    <div className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl border shadow-2xl backdrop-blur-md animate-slide-in ${bgColor}`}>
      <div className={`p-1 rounded-full bg-black/20 ${iconColor}`}>
        {type === 'success' ? <Icons.CheckCircle className="w-5 h-5" /> : <Icons.Trash className="w-5 h-5" />}
      </div>
      <div>
        <h4 className={`text-sm font-bold ${type === 'success' ? 'text-white' : 'text-white'}`}>
          {type === 'success' ? 'Sucesso' : 'Erro'}
        </h4>
        <p className={`text-xs ${textColor}`}>{message}</p>
      </div>
      <button onClick={onClose} className="ml-2 text-white/50 hover:text-white">
        ✕
      </button>
    </div>
  );
};