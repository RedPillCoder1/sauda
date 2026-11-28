import { useState, type FormEvent } from 'react';

interface DebugInputProps {
  label: string;
  disabled: boolean;
  onSubmit: (text: string) => void;
}

/** Shown only with ?debug=1: typed text stands in for speech, for quick testing. */
export function DebugInput({ label, disabled, onSubmit }: DebugInputProps) {
  const [text, setText] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;
    onSubmit(value);
    setText('');
  };

  return (
    <form className="debug" onSubmit={submit}>
      <input
        className="debug__input"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Type instead of speaking"
        aria-label={label}
        disabled={disabled}
      />
      <button type="submit" className="debug__send" disabled={disabled || !text.trim()}>
        Send
      </button>
    </form>
  );
}
