import React from 'react';

export function NexusLogo({ size = 36, showText = true, lightText = false }) {
  const gradId = `nexus-grad-${Math.random().toString(36).slice(2, 7)}`;

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0">
        <defs>
          <linearGradient id={gradId} x1="15" y1="15" x2="85" y2="85" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="50%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
        <polygon points="50,6 88,28 88,72 50,94 12,72 12,28" stroke={`url(#${gradId})`} strokeWidth="4.5" strokeLinejoin="round" />
        <path d="M27 72V34L44 48V63L35 55V72H27Z" stroke={`url(#${gradId})`} strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M73 28V66L56 52V37L65 45V28H73Z" stroke={`url(#${gradId})`} strokeWidth="3.5" strokeLinejoin="round" />
        <line x1="33" y1="30" x2="45" y2="43" stroke={`url(#${gradId})`} strokeWidth="4" strokeLinecap="round" />
        <line x1="55" y1="57" x2="67" y2="70" stroke={`url(#${gradId})`} strokeWidth="4" strokeLinecap="round" />
        <circle cx="50" cy="50" r="8.5" stroke={`url(#${gradId})`} strokeWidth="3.5" fill="#0B0F19" />
        <circle cx="50" cy="50" r="3.5" fill="#38BDF8" />
      </svg>
      {showText && (
        <div className="flex flex-col leading-none">
          <span className={`text-xl font-bold tracking-wider lowercase ${lightText ? 'text-white' : 'text-[#0B0F19]'}`}>nexus</span>
          <span className={`text-[10px] font-medium tracking-wide mt-0.5 ${lightText ? 'text-slate-400' : 'text-slate-500'}`}>by iuaiclub</span>
        </div>
      )}
    </div>
  );
}
