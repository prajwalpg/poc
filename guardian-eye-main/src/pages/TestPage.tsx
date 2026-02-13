import { useEffect } from 'react';
import { useProctor } from '@/context/ProctorContext';
import { useBrowserDetection } from '@/hooks/useBrowserDetection';
import CameraFeed from '@/components/proctoring/CameraFeed';
import QuestionPanel from '@/components/proctoring/QuestionPanel';
import { Shield, AlertTriangle } from 'lucide-react';
import { SEVERITY_COLORS } from '@/lib/violations';

const TestPage = () => {
  const { setTestActive, setTestStartTime, trustScore, violations } = useProctor();
  useBrowserDetection();

  useEffect(() => {
    setTestActive(true);
    setTestStartTime(new Date());
    document.documentElement.requestFullscreen?.().catch(() => {});
    return () => setTestActive(false);
  }, [setTestActive, setTestStartTime]);

  const scoreColor = trustScore > 70 ? 'text-success' : trustScore > 40 ? 'text-warning' : 'text-destructive';

  return (
    <div className="min-h-screen bg-background grid-bg flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3 border-b border-border/50 bg-card/50 backdrop-blur">
        <div className="flex items-center gap-3">
          <Shield className="w-5 h-5 text-primary" />
          <span className="font-bold text-sm">ProctorGuard</span>
          <div className="flex items-center gap-1.5 ml-4">
            <div className="w-2 h-2 rounded-full bg-destructive animate-pulse-live" />
            <span className="text-xs text-muted-foreground">MONITORING</span>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Violations:</span>
            <span className="text-sm font-mono font-bold text-destructive">{violations.length}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Trust Score:</span>
            <span className={`text-sm font-mono font-bold ${scoreColor}`}>{trustScore}%</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 grid grid-cols-1 lg:grid-cols-5 gap-4 overflow-hidden">
        {/* Camera Section */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <CameraFeed />
          {/* Violation Log */}
          <div className="flex-1 min-h-0 bg-card/50 border border-border/50 rounded-lg p-3 overflow-hidden flex flex-col">
            <h4 className="text-xs uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-destructive animate-pulse-live" />
              Violation Log
            </h4>
            <div className="flex-1 overflow-y-auto space-y-1 text-xs font-mono">
              {violations.length === 0 ? (
                <p className="text-muted-foreground italic">No violations detected</p>
              ) : (
                [...violations].reverse().slice(0, 20).map(v => (
                  <div key={v.id} className="flex items-start gap-2 py-1 border-b border-border/30 animate-fade-in-up">
                    <span className="text-muted-foreground shrink-0">
                      {v.timestamp.toLocaleTimeString()}
                    </span>
                    <span className={SEVERITY_COLORS[v.severity]}>{v.type}</span>
                    <span className="text-muted-foreground truncate">{v.message}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Question Section */}
        <div className="lg:col-span-3 bg-card/50 border border-border/50 rounded-lg p-6">
          <QuestionPanel />
        </div>
      </main>
    </div>
  );
};

export default TestPage;
