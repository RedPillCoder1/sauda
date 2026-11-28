import type { InputLang } from '../speech/engine';

interface ToolbarProps {
  started: boolean;
  starting: boolean;
  inputLang: InputLang;
  onStart: () => void;
  onLangChange: (lang: InputLang) => void;
}

const languages: { value: InputLang; label: string }[] = [
  { value: 'hi-IN', label: 'Hindi' },
  { value: 'mr-IN', label: 'Marathi' },
];

export function Toolbar({ started, starting, inputLang, onStart, onLangChange }: ToolbarProps) {
  if (!started) {
    return (
      <div className="start">
        <button type="button" className="start__button" onClick={onStart} disabled={starting}>
          Shuru karein
        </button>
        <p className="start__hint">Start the demo. Chrome will ask to use your microphone.</p>
      </div>
    );
  }

  return (
    <div className="toolbar">
      <span className="toolbar__label" id="input-lang">
        Speech input
      </span>
      <div className="segmented" role="radiogroup" aria-labelledby="input-lang">
        {languages.map((lang) => (
          <button
            key={lang.value}
            type="button"
            role="radio"
            aria-checked={inputLang === lang.value}
            className={`segmented__option${inputLang === lang.value ? ' segmented__option--on' : ''}`}
            onClick={() => onLangChange(lang.value)}
          >
            {lang.label}
          </button>
        ))}
      </div>
    </div>
  );
}
