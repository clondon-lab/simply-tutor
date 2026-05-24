import { useEffect, useState } from 'react';

const MESSAGES = [
  'Reading your problem…',
  'Working through the steps…',
  'Checking my work…',
  'Almost ready…',
];

export default function LoadingSpinner() {
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setMsgIndex(i => (i + 1) % MESSAGES.length);
    }, 2000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex flex-col items-center gap-4 py-12" aria-live="polite" aria-label="Loading analysis">
      <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      <p className="text-gray-500 text-sm animate-pulse">{MESSAGES[msgIndex]}</p>
    </div>
  );
}
