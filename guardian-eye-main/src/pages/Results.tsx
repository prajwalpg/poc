import { useProctor } from '@/context/ProctorContext';
import { Shield, AlertTriangle, CheckCircle2, XCircle, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { SEVERITY_COLORS } from '@/lib/violations';
import type { ViolationSeverity } from '@/lib/violations';
import { QUESTIONS } from '@/data/questions';

const Results = () => {
  const { violations, trustScore, username, testStartTime, answers } = useProctor();
  const navigate = useNavigate();

  const duration = testStartTime
    ? Math.floor((Date.now() - testStartTime.getTime()) / 1000)
    : 0;
  const formatDuration = (s: number) =>
    `${Math.floor(s / 60)}m ${s % 60}s`;

  const severityCounts = violations.reduce<Record<string, number>>((acc, v) => {
    acc[v.severity] = (acc[v.severity] || 0) + 1;
    return acc;
  }, {});

  const scoreColor = trustScore > 70 ? 'text-success' : trustScore > 40 ? 'text-warning' : 'text-destructive';
  const verdict = trustScore > 70 ? 'Low Risk' : trustScore > 40 ? 'Medium Risk' : 'High Risk';
  const VerdictIcon = trustScore > 70 ? CheckCircle2 : trustScore > 40 ? AlertTriangle : XCircle;

  // Calculate test score
  // Calculate test score
  const allQuestions = QUESTIONS.flatMap(m => m.questions);
  const correctAnswers = Object.entries(answers).filter(([qIdx, aIdx]) => {
    const q = allQuestions[parseInt(qIdx)];
    return q && q.correct === aIdx;
  }).length;
  const totalQuestions = allQuestions.length;
  const testScorePercentage = Math.round((correctAnswers / totalQuestions) * 100);

  return (
    <div className="min-h-screen bg-background grid-bg p-6">
      <div className="max-w-4xl mx-auto animate-fade-in-up">
        <div className="flex items-center gap-3 mb-8">
          <Shield className="w-6 h-6 text-primary" />
          <h1 className="text-xl font-bold">Assessment Report</h1>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <StatCard label="Candidate" value={username || 'Unknown'} />
          <StatCard label="Duration" value={formatDuration(duration)} />
          <div className="bg-card/80 border border-border/50 rounded-lg p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Test Score</p>
            <p className="text-2xl font-mono font-bold text-primary">
              {correctAnswers}/{totalQuestions}
            </p>
          </div>
          <div className="bg-card/80 border border-border/50 rounded-lg p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Trust Score</p>
            <p className={`text-2xl font-mono font-bold ${scoreColor}`}>{trustScore}%</p>
          </div>
        </div>

        {/* Verdict */}
        <div className={`flex items-center gap-4 p-4 rounded-lg mb-8 border ${trustScore > 70 ? 'bg-success/10 border-success/30' : trustScore > 40 ? 'bg-warning/10 border-warning/30' : 'bg-destructive/10 border-destructive/30'
          }`}>
          <VerdictIcon className={`w-8 h-8 ${scoreColor}`} />
          <div>
            <p className={`font-bold ${scoreColor}`}>{verdict}</p>
            <p className="text-sm text-muted-foreground">
              {violations.length} violation{violations.length !== 1 ? 's' : ''} detected during the assessment
            </p>
          </div>
        </div>

        {/* Severity breakdown */}
        <div className="grid grid-cols-4 gap-3 mb-8">
          {(['critical', 'high', 'medium', 'low'] as ViolationSeverity[]).map(sev => (
            <div key={sev} className="bg-card/50 border border-border/50 rounded-lg p-3 text-center">
              <p className="text-xs text-muted-foreground capitalize mb-1">{sev}</p>
              <p className={`text-lg font-mono font-bold ${SEVERITY_COLORS[sev]}`}>
                {severityCounts[sev] || 0}
              </p>
            </div>
          ))}
        </div>

        {/* Violation Table */}
        <div className="bg-card/50 border border-border/50 rounded-lg overflow-hidden mb-8">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-border/50">
            <BarChart3 className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-medium">Detailed Violation Log</h3>
          </div>
          {violations.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-success" />
              <p>No violations detected — clean session</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50 text-muted-foreground text-xs uppercase tracking-wider">
                    <th className="p-3 text-left">#</th>
                    <th className="p-3 text-left">Time</th>
                    <th className="p-3 text-left">Violation</th>
                    <th className="p-3 text-left">Severity</th>
                    <th className="p-3 text-left">Details</th>
                    <th className="p-3 text-right">Points</th>
                  </tr>
                </thead>
                <tbody>
                  {violations.map((v, i) => (
                    <tr key={v.id} className="border-b border-border/30 hover:bg-secondary/30">
                      <td className="p-3 font-mono text-muted-foreground">{i + 1}</td>
                      <td className="p-3 font-mono text-xs">{v.timestamp.toLocaleTimeString()}</td>
                      <td className="p-3 font-medium">{v.type}</td>
                      <td className="p-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full border ${v.severity === 'critical' ? 'bg-destructive/20 border-destructive/30 text-destructive' :
                          v.severity === 'high' ? 'bg-destructive/10 border-destructive/20 text-destructive' :
                            v.severity === 'medium' ? 'bg-warning/10 border-warning/20 text-warning' :
                              'bg-muted border-border text-muted-foreground'
                          }`}>
                          {v.severity}
                        </span>
                      </td>
                      <td className="p-3 text-muted-foreground text-xs">{v.message}</td>
                      <td className="p-3 text-right font-mono text-destructive">-{v.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="flex gap-4">
          <Button onClick={() => navigate('/')} variant="outline">
            Back to Login
          </Button>
          <Button
            onClick={() => window.print()}
            className="bg-primary text-primary-foreground"
          >
            Print Report
          </Button>
        </div>

        <p className="mt-8 text-xs text-muted-foreground border-t border-border/50 pt-4">
          ⚠️ Ethical Notice: This report is generated by automated detection systems. False positives are possible.
          Gaze-based and behavior-based signals should be reviewed by a human proctor before any decisions are made.
          All processing was performed locally in the browser — no video or audio data was transmitted.
        </p>
      </div>
    </div>
  );
};

const StatCard = ({ label, value }: { label: string; value: string }) => (
  <div className="bg-card/80 border border-border/50 rounded-lg p-4 text-center">
    <p className="text-xs text-muted-foreground mb-1">{label}</p>
    <p className="text-sm font-medium truncate">{value}</p>
  </div>
);

export default Results;
