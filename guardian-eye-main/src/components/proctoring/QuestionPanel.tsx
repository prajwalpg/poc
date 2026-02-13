
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProctor } from '@/context/ProctorContext';
import { Button } from '@/components/ui/button';
import { Clock, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';
import { QUESTIONS } from '@/data/questions';

const TOTAL_TIME = 3600; // 1 hour in seconds

const QuestionPanel = () => {
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TOTAL_TIME);
  const { answers, setAnswer, setTestActive } = useProctor();
  const navigate = useNavigate();

  // Flatten questions for easier linear navigation
  const allQuestions = useMemo(() => {
    return QUESTIONS.flatMap((module, mIdx) =>
      module.questions.map((q, qIdx) => ({
        ...q,
        moduleTitle: module.title,
        globalIndex: mIdx * 100 + qIdx, // Unique ID strategy or just use array index
        originalModuleIndex: mIdx,
        originalQuestionIndex: qIdx
      }))
    );
  }, []);

  const currentQ = allQuestions[currentQIndex];

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleEnd();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleEnd = useCallback(() => {
    setTestActive(false);
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => { });
    }
    navigate('/results');
  }, [navigate, setTestActive]);

  const formatTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const isLowTime = timeLeft < 300;

  // Helper to get answer for current flattened question
  // We need to map linear index back to module/question index for storage if we kept storage same
  // OR we update storage to use linear index.
  // The useProctor context stores answers as Record<number, number>.
  // Let's use a composite key or just linear index.
  // To minimize context changes, let's map linear index to a unique number: (moduleIndex * 1000) + questionIndex
  // But wait, the previous implementation used simple index.
  // Let's change the key strategy in useProctor or just use linear index here if possible.
  // Actually, useProctor keys are just numbers. Let's use linear index (0 to N) for simplicity in this session.
  // But we need to match it in Results.tsx. 
  // Let's use linear index here 0..N.

  return (
    <div className="flex flex-col h-full">
      {/* Timer */}
      <div className={`flex items-center justify-between p-4 rounded-lg mb-4 border ${isLowTime ? 'bg-destructive/10 border-destructive/30' : 'bg-secondary/50 border-border/50'}`}>
        <div className="flex items-center gap-2">
          <Clock className={`w-4 h-4 ${isLowTime ? 'text-destructive' : 'text-primary'}`} />
          <span className="text-sm text-muted-foreground">Time Remaining</span>
        </div>
        <span className={`font-mono text-lg font-bold ${isLowTime ? 'text-destructive' : 'text-foreground'}`}>
          {formatTime(timeLeft)}
        </span>
      </div>

      {/* Module Title & Progress */}
      <div className="mb-4">
        <h2 className="text-xl font-bold text-primary mb-2">{currentQ.moduleTitle}</h2>
        <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
          <div
            className="bg-primary h-full transition-all duration-300"
            style={{ width: `${((currentQIndex + 1) / allQuestions.length) * 100}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-muted-foreground mt-1">
          <span>Question {currentQIndex + 1} of {allQuestions.length}</span>
          <span>{Math.round(((currentQIndex + 1) / allQuestions.length) * 100)}% Completed</span>
        </div>
      </div>

      {/* Question */}
      <div className="flex-1 overflow-y-auto pr-2">
        <h3 className="text-lg font-medium mb-6">{currentQ.q}</h3>

        <div className="space-y-3">
          {currentQ.opts.map((opt, i) => (
            <button
              key={i}
              onClick={() => setAnswer(currentQIndex, i)}
              className={`w-full text-left p-4 rounded-lg border transition-all ${answers[currentQIndex] === i
                ? 'bg-primary/10 border-primary text-foreground'
                : 'bg-secondary/30 border-border/50 text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                }`}
            >
              <span className="font-mono text-xs mr-3 opacity-50">{String.fromCharCode(65 + i)}</span>
              {opt}
            </button>
          ))}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between pt-6 mt-4 border-t border-border/50">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setCurrentQIndex(Math.max(0, currentQIndex - 1))}
          disabled={currentQIndex === 0}
        >
          <ChevronLeft className="w-4 h-4 mr-1" /> Previous
        </Button>

        {currentQIndex < allQuestions.length - 1 ? (
          <Button
            size="sm"
            onClick={() => setCurrentQIndex(currentQIndex + 1)}
            className="bg-primary text-primary-foreground"
          >
            Next <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        ) : (
          <Button
            size="sm"
            onClick={handleEnd}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            <AlertTriangle className="w-4 h-4 mr-1" /> End Test
          </Button>
        )}
      </div>
    </div>
  );
};

export default QuestionPanel;
