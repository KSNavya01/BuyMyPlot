import React from 'react';

// Premium Icon System - Gold + Dark Theme
// All icons use consistent styling with gold accents

const iconStyle = {
  width: '100%',
  height: '100%',
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export const PremiumIcons = {
  // Buy Plot Icon
  BuyPlot: ({ size = 24, className = '' }: { size?: number; className?: string }) => (
    <svg {...iconStyle} width={size} height={size} className={className}>
      <path d="M3 12a9 9 0 1 1 18 0 9 9 0 0 1-18 0" />
      <path d="M12 8v8M8 12h8" />
      <path d="M12 3v2M12 19v2M21 12h2M3 12H1" />
    </svg>
  ),

  // Sell Property Icon
  SellProperty: ({ size = 24, className = '' }: { size?: number; className?: string }) => (
    <svg {...iconStyle} width={size} height={size} className={className}>
      <path d="M12 2L3 8v6a9 9 0 0 0 9 9 9 9 0 0 0 9-9V8l-9-6" />
      <path d="M12 13l3-3M12 13l-3-3M12 13v4" />
    </svg>
  ),

  // Wishlist Icon
  Wishlist: ({ size = 24, className = '' }: { size?: number; className?: string }) => (
    <svg {...iconStyle} width={size} height={size} className={className}>
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  ),

  // Verified Icon
  Verified: ({ size = 24, className = '' }: { size?: number; className?: string }) => (
    <svg {...iconStyle} width={size} height={size} className={className}>
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  ),

  // Contact Icon
  Contact: ({ size = 24, className = '' }: { size?: number; className?: string }) => (
    <svg {...iconStyle} width={size} height={size} className={className}>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      <circle cx="9" cy="10" r="1" fill="currentColor" />
      <circle cx="12" cy="10" r="1" fill="currentColor" />
      <circle cx="15" cy="10" r="1" fill="currentColor" />
    </svg>
  ),

  // Upload Icon
  Upload: ({ size = 24, className = '' }: { size?: number; className?: string }) => (
    <svg {...iconStyle} width={size} height={size} className={className}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  ),

  // AI Icon
  AI: ({ size = 24, className = '' }: { size?: number; className?: string }) => (
    <svg {...iconStyle} width={size} height={size} className={className}>
      <circle cx="12" cy="12" r="10" />
      <path d="M8 12h8M12 8v8" />
      <circle cx="7" cy="7" r="0.5" fill="currentColor" />
      <circle cx="17" cy="7" r="0.5" fill="currentColor" />
      <circle cx="7" cy="17" r="0.5" fill="currentColor" />
      <circle cx="17" cy="17" r="0.5" fill="currentColor" />
    </svg>
  ),

  // Budget Filter Icon
  Budget: ({ size = 24, className = '' }: { size?: number; className?: string }) => (
    <svg {...iconStyle} width={size} height={size} className={className}>
      <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  ),

  // Location Icon
  Location: ({ size = 24, className = '' }: { size?: number; className?: string }) => (
    <svg {...iconStyle} width={size} height={size} className={className}>
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" fill="currentColor" />
    </svg>
  ),

  // Map Icon
  Map: ({ size = 24, className = '' }: { size?: number; className?: string }) => (
    <svg {...iconStyle} width={size} height={size} className={className}>
      <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
      <line x1="8" y1="2" x2="8" y2="18" />
      <line x1="16" y1="6" x2="16" y2="22" />
    </svg>
  ),

  // Chat Icon
  Chat: ({ size = 24, className = '' }: { size?: number; className?: string }) => (
    <svg {...iconStyle} width={size} height={size} className={className}>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  ),

  // Premium Badge Icon
  Premium: ({ size = 24, className = '' }: { size?: number; className?: string }) => (
    <svg {...iconStyle} width={size} height={size} className={className}>
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  ),

  // Search Icon
  Search: ({ size = 24, className = '' }: { size?: number; className?: string }) => (
    <svg {...iconStyle} width={size} height={size} className={className}>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </svg>
  ),

  // Home Icon
  Home: ({ size = 24, className = '' }: { size?: number; className?: string }) => (
    <svg {...iconStyle} width={size} height={size} className={className}>
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),

  // Settings Icon
  Settings: ({ size = 24, className = '' }: { size?: number; className?: string }) => (
    <svg {...iconStyle} width={size} height={size} className={className}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 1v6m0 6v6M4.22 4.22l4.24 4.24m2.98 2.98l4.24 4.24M1 12h6m6 0h6m-14.78 7.78l4.24-4.24m2.98-2.98l4.24-4.24" />
    </svg>
  ),

  // User Icon
  User: ({ size = 24, className = '' }: { size?: number; className?: string }) => (
    <svg {...iconStyle} width={size} height={size} className={className}>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),

  // Arrow Right Icon
  ArrowRight: ({ size = 24, className = '' }: { size?: number; className?: string }) => (
    <svg {...iconStyle} width={size} height={size} className={className}>
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  ),

  // Star Icon
  Star: ({ size = 24, className = '' }: { size?: number; className?: string }) => (
    <svg {...iconStyle} width={size} height={size} className={className}>
      <polygon points="12 2 15.09 10.26 24 10.27 17 16.14 19.09 24.26 12 18.9 4.91 24.26 6.91 16.14 0 10.27 8.91 10.26 12 2" />
    </svg>
  ),

  // Check Icon
  Check: ({ size = 24, className = '' }: { size?: number; className?: string }) => (
    <svg {...iconStyle} width={size} height={size} className={className}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),

  // Close Icon
  Close: ({ size = 24, className = '' }: { size?: number; className?: string }) => (
    <svg {...iconStyle} width={size} height={size} className={className}>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),

  // Menu Icon
  Menu: ({ size = 24, className = '' }: { size?: number; className?: string }) => (
    <svg {...iconStyle} width={size} height={size} className={className}>
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  ),
};

// Icon Wrapper Component with Gold Styling
export const PremiumIcon = ({
  icon,
  size = 24,
  color = 'gold',
  className = '',
}: {
  icon: (props: { size?: number; className?: string }) => JSX.Element;
  size?: number;
  color?: 'gold' | 'white' | 'black' | 'gray';
  className?: string;
}) => {
  const colorMap = {
    gold: 'text-[#d4af37]',
    white: 'text-white',
    black: 'text-black',
    gray: 'text-gray-400',
  };

  return (
    <span className={`inline-flex ${colorMap[color]} ${className}`}>
      {icon({ size })}
    </span>
  );
};

// Icon Button Component
export const IconButton = ({
  icon,
  onClick,
  label,
  variant = 'primary',
  size = 'md',
}: {
  icon: (props: { size?: number; className?: string }) => JSX.Element;
  onClick?: () => void;
  label?: string;
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'sm' | 'md' | 'lg';
}) => {
  const sizeMap = {
    sm: 16,
    md: 24,
    lg: 32,
  };

  const buttonSizeClass = {
    sm: 'p-2',
    md: 'p-3',
    lg: 'p-4',
  };

  const variantClass = {
    primary: 'bg-gradient-to-br from-[#d4af37] to-[#e8d5b7] text-black hover:shadow-lg',
    secondary: 'bg-[rgba(212,175,55,0.1)] text-[#d4af37] border border-[rgba(212,175,55,0.3)] hover:bg-[rgba(212,175,55,0.2)]',
    outline: 'border-2 border-[#d4af37] text-[#d4af37] hover:bg-[rgba(212,175,55,0.1)]',
  };

  return (
    <button
      onClick={onClick}
      title={label}
      className={`inline-flex items-center justify-center rounded-lg transition-all ${buttonSizeClass[size]} ${variantClass[variant]}`}
    >
      {icon({ size: sizeMap[size] })}
    </button>
  );
};
