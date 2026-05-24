import { useState } from 'react';

const MAX_SESSIONS = 20;

export function useSession() {
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);

  function addSession(sessionData) {
    const newSession = { id: crypto.randomUUID(), timestamp: Date.now(), ...sessionData };
    setSessions(prev => [newSession, ...prev].slice(0, MAX_SESSIONS));
    setActiveSessionId(newSession.id);
    return newSession.id;
  }

  function updateSession(id, updates) {
    setSessions(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  }

  function getActiveSession() {
    return sessions.find(s => s.id === activeSessionId) ?? null;
  }

  return { sessions, activeSessionId, setActiveSessionId, addSession, updateSession, getActiveSession };
}
