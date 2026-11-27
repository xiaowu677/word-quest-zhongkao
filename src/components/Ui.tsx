import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { FullscreenButton } from "./FullscreenButton";

export function PageHeader({
  eyebrow,
  title,
  description,
  action
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
        <h1>{title}</h1>
        {description ? <p>{description}</p> : null}
      </div>
      <div className="page-header-actions">
        {action}
        <FullscreenButton />
      </div>
    </header>
  );
}

export function ProgressBar({
  value,
  tone = "green",
  label
}: {
  value: number;
  tone?: "green" | "gold" | "coral" | "blue";
  label?: string;
}) {
  return (
    <div
      className={`progress-track tone-${tone}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
    >
      <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function StatTile({
  label,
  value,
  note,
  tone = "plain"
}: {
  label: string;
  value: string | number;
  note?: string;
  tone?: "plain" | "green" | "gold" | "coral";
}) {
  return (
    <article className={`stat-tile stat-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {note ? <small>{note}</small> : null}
    </article>
  );
}

export function ActionRow({
  icon,
  title,
  detail,
  onClick,
  disabled
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="action-row"
      onClick={onClick}
      disabled={disabled}
    >
      <span className="action-icon">{icon}</span>
      <span>
        <strong>{title}</strong>
        <small>{detail}</small>
      </span>
      <ChevronRight size={19} />
    </button>
  );
}

export function EmptyState({
  icon,
  title,
  description
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}
