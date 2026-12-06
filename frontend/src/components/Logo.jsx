import { Link } from 'react-router-dom';

export function LogoMark({ className = 'h-8 w-8' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="rgb(var(--lilac-600))" />
      <g fill="none" stroke="#fff" strokeWidth="1.4" strokeLinecap="round">
        <path d="M3.5 9c4.5 1.8 10 1.8 17-1" />
        <path d="M2.5 14c5.5 2.2 12 2.2 19-1" />
        <path d="M8 3.2c1.4 6 1.4 11-1 17.6" />
      </g>
    </svg>
  );
}

export default function Logo() {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5 rounded-md" aria-label="StitchCraft AI home">
      <LogoMark />
      <span className="text-lg font-extrabold tracking-tight">StitchCraft AI</span>
    </Link>
  );
}
