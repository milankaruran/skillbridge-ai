import React from 'react';

interface LogoProps {
  className?: string;
  showText?: boolean;
  darkText?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ className = '', showText = true, darkText = true }) => {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#101828] via-[#134E4A] to-[#0D9488] shadow-sm ring-1 ring-white/15">
        <svg
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-6 w-6"
          aria-hidden="true"
        >
          {/* Bridge Arch */}
          <path
            d="M5 24C8.5 15 13 12 18 12C23 12 27.5 15 31 24"
            stroke="#22D3EE"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Bridge Deck */}
          <path
            d="M4 24.5H32"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Bridge Pillars */}
          <path d="M11 16.5V24.5M25 16.5V24.5" stroke="white" strokeOpacity="0.8" strokeWidth="1.6" strokeLinecap="round" />
          {/* AI Neural Spark Node */}
          <path
            d="M18 5.5L19.3 8.7L22.5 10L19.3 11.3L18 14.5L16.7 11.3L13.5 10L16.7 8.7L18 5.5Z"
            fill="#22D3EE"
          />
        </svg>
      </div>
      {showText && (
        <div className="flex flex-col leading-none">
          <span
            className={`text-[17px] font-bold tracking-tight ${
              darkText ? 'text-[#101828] dark:text-white' : 'text-white'
            }`}
          >
            SkillBridge <span className="text-[#0D9488] dark:text-[#22D3EE]">AI</span>
          </span>
          <span className="text-[10px] font-medium tracking-wider uppercase text-slate-500 dark:text-slate-400">
            Career Intelligence
          </span>
        </div>
      )}
    </div>
  );
};
