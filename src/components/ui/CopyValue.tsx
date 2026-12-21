'use client';

import './CopyValue.css';
import { useEffect, useRef, useState } from 'react';
import { CheckIcon, CopyIcon } from './icons';

const FEEDBACK_MS = 1600;

interface CopyValueProps {
  value: string;
  title: string;
  feedback?: string;
}

export function CopyValue({ value, title, feedback = 'Скопировано' }: CopyValueProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      return;
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), FEEDBACK_MS);
  };

  return (
    <button type="button" className="copy__button" onClick={copy} title={title} aria-label={`${title}: ${value}`}>
      <span className="mono-num">{value}</span>
      {copied ? (
        <CheckIcon className="copy__icon copy__icon--done" width={14} height={14} strokeWidth={2.4} />
      ) : (
        <CopyIcon className="copy__icon" width={14} height={14} />
      )}
      {copied && (
        <span className="copy__tooltip" role="status">
          {feedback}
        </span>
      )}
    </button>
  );
}
