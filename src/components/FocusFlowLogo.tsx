import React from 'react';

interface FocusFlowLogoProps {
    size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
    sm: 'w-8 h-8 rounded-lg',
    md: 'w-9 h-9 rounded-xl',
    lg: 'w-12 h-12 rounded-2xl',
};

export const FocusFlowLogo: React.FC<FocusFlowLogoProps> = ({ size = 'md' }) => {
    return (
        <div
            className={`${SIZE_CLASSES[size]} bg-gradient-to-tr from-brand-600 to-brand-400 flex items-center justify-center shadow-lg shadow-brand-500/25 shrink-0`}
        >
            <svg viewBox="0 0 64 64" className="w-[72%] h-[72%]" fill="none" aria-hidden="true">
                <circle cx="32" cy="32" r="22" stroke="white" strokeOpacity="0.3" strokeWidth="4.5" />
                <path
                    d="M32 10 A22 22 0 1 1 13 43"
                    stroke="white"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                />
                <path
                    d="M35 19 L24.5 33.5 H32 L29 45 L39.5 30.5 H32 Z"
                    fill="white"
                />
            </svg>
        </div>
    );
};
