import { useEffect } from 'react';

function isEditableElement(target) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') {
    return true;
  }
  return target.isContentEditable;
}

export function useDrawerKeyboardShortcuts({
  enabled,
  onPrevDay,
  onNextDay,
  onMarkAllPresent,
  onMarkAllAbsent,
  onEscape,
}) {
  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onEscape();
        return;
      }

      if (isEditableElement(event.target)) {
        return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        onPrevDay();
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        onNextDay();
        return;
      }

      if (event.shiftKey && (event.key === 'P' || event.key === 'p')) {
        event.preventDefault();
        onMarkAllPresent();
        return;
      }

      if (event.shiftKey && (event.key === 'A' || event.key === 'a')) {
        event.preventDefault();
        onMarkAllAbsent();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    enabled,
    onEscape,
    onMarkAllAbsent,
    onMarkAllPresent,
    onNextDay,
    onPrevDay,
  ]);
}
