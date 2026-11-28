import type { ReactNode } from 'react';

export type PhoneActivity = 'idle' | 'listening' | 'speaking';

interface PhoneFrameProps {
  /** Who is holding this phone, e.g. "Driver · Suresh". */
  title: string;
  /** Small line under the title, e.g. the truck number. */
  subtitle: string;
  activity: PhoneActivity;
  /** An incoming call: the frame shakes gently until it is answered. */
  ringing?: boolean;
  children?: ReactNode;
  /** Pinned to the bottom of the screen, e.g. the mic button. */
  dock?: ReactNode;
}

const statusLabel: Record<PhoneActivity, string | null> = {
  idle: null,
  listening: 'Sun raha hoon',
  speaking: 'Sauda bol raha hai',
};

export function PhoneFrame({ title, subtitle, activity, ringing = false, children, dock }: PhoneFrameProps) {
  const status = ringing ? 'Call aa raha hai' : statusLabel[activity];
  const pillTone = ringing ? 'ringing' : activity;
  return (
    <section className={`phone phone--${activity}${ringing ? ' phone--ringing' : ''}`} aria-label={title}>
      <header className="phone__header">
        <div className="phone__who">
          <span className="phone__title">{title}</span>
          <span className="phone__subtitle">{subtitle}</span>
        </div>
        {status && (
          <span className={`status-pill status-pill--${pillTone}`}>
            <span className="status-pill__dot" />
            {status}
          </span>
        )}
      </header>
      <div className="phone__screen">{children}</div>
      {dock && <div className="phone__dock">{dock}</div>}
    </section>
  );
}
