import type { ReactNode } from 'react';

export type PhoneActivity = 'idle' | 'listening' | 'speaking';

interface PhoneFrameProps {
  /** Who is holding this phone, e.g. "Driver · Suresh". */
  title: string;
  /** Small line under the title, e.g. the truck number. */
  subtitle: string;
  activity: PhoneActivity;
  children?: ReactNode;
  /** Pinned to the bottom of the screen, e.g. the mic button. */
  dock?: ReactNode;
}

const statusLabel: Record<PhoneActivity, string | null> = {
  idle: null,
  listening: 'Sun raha hoon',
  speaking: 'Sauda bol raha hai',
};

export function PhoneFrame({ title, subtitle, activity, children, dock }: PhoneFrameProps) {
  const status = statusLabel[activity];
  return (
    <section className={`phone phone--${activity}`} aria-label={title}>
      <header className="phone__header">
        <div className="phone__who">
          <span className="phone__title">{title}</span>
          <span className="phone__subtitle">{subtitle}</span>
        </div>
        {status && (
          <span className={`status-pill status-pill--${activity}`}>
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
