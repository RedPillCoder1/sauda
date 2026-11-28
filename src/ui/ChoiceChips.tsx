import type { Choices } from '../flow/choices';

interface ChoiceChipsProps {
  choices: Choices;
  onPick: (text: string) => void;
}

/** Tap options for a field the owner couldn't get across by voice twice. */
export function ChoiceChips({ choices, onPick }: ChoiceChipsProps) {
  return (
    <div className="choices" role="group" aria-label="Pick an answer">
      <span className="choices__title">Ya neeche se chuniye</span>
      <div className="choices__list">
        {choices.options.map((option) => (
          <button key={option.text} type="button" className="chip" onClick={() => onPick(option.text)}>
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
