import { useEffect } from 'react';
import { useProctor } from '@/context/ProctorContext';

export const useBrowserDetection = () => {
  const { addViolation, isTestActive } = useProctor();

  useEffect(() => {
    if (!isTestActive) return;

    const onVisibility = () => {
      if (document.hidden) {
        addViolation('Tab Switch', 'high', 'Candidate switched to another tab');
      }
    };

    const onBlur = () => {
      addViolation('Window Blur', 'medium', 'Application window lost focus');
    };

    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        addViolation('Fullscreen Exit', 'high', 'Candidate exited fullscreen mode');
      }
    };

    const onCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      addViolation('Copy Attempt', 'high', 'Candidate attempted to copy content');
    };

    const onPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      addViolation('Paste Attempt', 'high', 'Candidate attempted to paste content');
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (e.altKey && e.key === 'Tab') ||
        (e.metaKey && e.key === ' ') ||
        e.key === 'PrintScreen' ||
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J'))
      ) {
        e.preventDefault();
        addViolation('Forbidden Shortcut', 'high', `Blocked shortcut: ${e.key}`);
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      addViolation('Right Click', 'low', 'Candidate attempted right-click');
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('copy', onCopy);
    document.addEventListener('paste', onPaste);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('contextmenu', onContextMenu);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('paste', onPaste);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('contextmenu', onContextMenu);
    };
  }, [isTestActive, addViolation]);
};
