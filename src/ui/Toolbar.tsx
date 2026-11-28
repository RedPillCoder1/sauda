import { scenarioLabels } from '../brokers/scenarios';
import type { Scenario } from '../data/types';
import type { InputLang } from '../speech/engine';
import { ResetIcon } from './icons';

interface ToolbarProps {
  started: boolean;
  starting: boolean;
  inputLang: InputLang;
  scenario: Scenario;
  /** The market can't change once brokers are being called. */
  scenarioLocked: boolean;
  onStart: () => void;
  onLangChange: (lang: InputLang) => void;
  onScenarioChange: (scenario: Scenario) => void;
  resetting: boolean;
  onReset: () => void;
  /** Live mode: null while checking, false when no key is set on the server. */
  liveAvailable: boolean | null;
  liveOn: boolean;
  onLiveChange: (on: boolean) => void;
}

interface Option<T> {
  value: T;
  label: string;
}

interface SegmentedProps<T> {
  label: string;
  options: Option<T>[];
  value: T;
  disabled?: boolean;
  /** Options that can't be picked right now. */
  unavailable?: T[];
  onChange: (value: T) => void;
}

function Segmented<T extends string>({ label, options, value, disabled = false, unavailable = [], onChange }: SegmentedProps<T>) {
  const id = `seg-${label.replace(/\s/g, '-').toLowerCase()}`;
  return (
    <div className="toolbar__group">
      <span className="toolbar__label" id={id}>
        {label}
      </span>
      <div className="segmented" role="radiogroup" aria-labelledby={id}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={value === option.value}
            disabled={disabled || unavailable.includes(option.value)}
            className={`segmented__option${value === option.value ? ' segmented__option--on' : ''}`}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const languages: Option<InputLang>[] = [
  { value: 'hi-IN', label: 'Hindi' },
  { value: 'mr-IN', label: 'Marathi' },
];

const modes: Option<'demo' | 'live'>[] = [
  { value: 'demo', label: 'Demo' },
  { value: 'live', label: 'Live' },
];

const markets = (Object.keys(scenarioLabels) as Scenario[]).map((value) => ({ value, label: scenarioLabels[value] }));

export function Toolbar(props: ToolbarProps) {
  const { started, starting, inputLang, scenario, scenarioLocked, onStart, onLangChange, onScenarioChange, resetting, onReset } = props;
  const { liveAvailable, liveOn, onLiveChange } = props;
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
      <Segmented label="Speech input" options={languages} value={inputLang} onChange={onLangChange} />
      <span className="toolbar__divider" aria-hidden />
      <Segmented label="Market" options={markets} value={scenario} disabled={scenarioLocked} onChange={onScenarioChange} />
      <span className="toolbar__divider" aria-hidden />
      <Segmented
        label="Mode"
        options={modes}
        value={liveOn ? 'live' : 'demo'}
        unavailable={liveAvailable ? [] : ['live']}
        onChange={(mode) => onLiveChange(mode === 'live')}
      />
      {liveAvailable === false && <span className="toolbar__note">Live: key not set</span>}
      <button type="button" className="toolbar__reset" onClick={onReset} disabled={resetting}>
        <ResetIcon />
        {resetting ? 'Resetting' : 'Reset demo'}
      </button>
    </div>
  );
}
