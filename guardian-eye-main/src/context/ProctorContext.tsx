import { createContext, useContext, useState, useCallback, useRef, ReactNode } from 'react';
import { Violation, ViolationSeverity, SEVERITY_POINTS } from '@/lib/violations';
import { toast } from 'sonner';

interface ProctorContextType {
  username: string;
  setUsername: (name: string) => void;
  violations: Violation[];
  addViolation: (type: string, severity: ViolationSeverity, message: string) => void;
  trustScore: number;
  isTestActive: boolean;
  setTestActive: (active: boolean) => void;
  answers: Record<number, number>;
  setAnswer: (q: number, a: number) => void;
  testStartTime: Date | null;
  setTestStartTime: (t: Date | null) => void;
}

const ProctorContext = createContext<ProctorContextType | null>(null);

export const useProctor = () => {
  const ctx = useContext(ProctorContext);
  if (!ctx) throw new Error('useProctor must be used within ProctorProvider');
  return ctx;
};

export const ProctorProvider = ({ children }: { children: ReactNode }) => {
  const [username, setUsername] = useState('');
  const [violations, setViolations] = useState<Violation[]>([]);
  const [isTestActive, setTestActive] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [testStartTime, setTestStartTime] = useState<Date | null>(null);
  const cooldownRef = useRef<Record<string, number>>({});

  const trustScore = Math.max(0, 100 - violations.reduce((sum, v) => sum + v.points, 0));

  const addViolation = useCallback((type: string, severity: ViolationSeverity, message: string) => {
    const now = Date.now();
    const lastTime = cooldownRef.current[type] || 0;
    if (now - lastTime < 1000) return;
    cooldownRef.current[type] = now;

    const violation: Violation = {
      id: `${now}-${Math.random().toString(36).slice(2, 6)}`,
      type,
      severity,
      message,
      timestamp: new Date(),
      points: SEVERITY_POINTS[severity],
    };

    setViolations(prev => [...prev, violation]);

    const icon = severity === 'critical' ? '🚨' : severity === 'high' ? '⚠️' : '⚡';
    toast.error(`${icon} ${type}`, {
      description: message,
      position: 'top-right',
      duration: 4000,
    });
  }, []);

  const setAnswer = useCallback((q: number, a: number) => {
    setAnswers(prev => ({ ...prev, [q]: a }));
  }, []);

  return (
    <ProctorContext.Provider value={{
      username, setUsername, violations, addViolation, trustScore,
      isTestActive, setTestActive, answers, setAnswer,
      testStartTime, setTestStartTime,
    }}>
      {children}
    </ProctorContext.Provider>
  );
};
