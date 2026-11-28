import type { PhoneActivity } from './PhoneFrame';
import { MicIcon, StopIcon } from './icons';

interface MicButtonProps {
  activity: PhoneActivity;
  disabled: boolean;
  onTap: () => void;
}

const labels: Record<PhoneActivity, { text: string; aria: string }> = {
  idle: { text: 'Bolo', aria: 'Start speaking' },
  listening: { text: 'Sun raha hoon', aria: 'Stop listening' },
  speaking: { text: 'Rokne ke liye dabaiye', aria: 'Interrupt Sauda' },
};

export function MicButton({ activity, disabled, onTap }: MicButtonProps) {
  const label = labels[activity];
  return (
    <div className="mic">
      <button
        type="button"
        className={`mic__button mic__button--${activity}`}
        onClick={onTap}
        disabled={disabled}
        aria-label={label.aria}
      >
        {activity === 'speaking' ? <StopIcon size={22} /> : <MicIcon size={26} />}
      </button>
      <span className="mic__label">{label.text}</span>
    </div>
  );
}
