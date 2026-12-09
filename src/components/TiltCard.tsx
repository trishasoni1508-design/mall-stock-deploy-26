import React, { useRef, useState } from 'react';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  maxTiltDeg?: number;
  glowColor?: string;
  isActive?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
  ariaPressed?: boolean;
}

export const TiltCard: React.FC<TiltCardProps> = ({
  children,
  className = '',
  maxTiltDeg = 7,
  glowColor,
  isActive = false,
  onClick,
  ariaLabel,
  ariaPressed,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [transformStyle, setTransformStyle] = useState<string>(
    'perspective(1200px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)'
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const midX = rect.width / 2;
    const midY = rect.height / 2;

    const rotateY = ((x - midX) / midX) * maxTiltDeg;
    const rotateX = -((y - midY) / midY) * maxTiltDeg;

    setTransformStyle(
      `perspective(1200px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.012, 1.012, 1.012)`
    );
  };

  const handleMouseLeave = () => {
    setTransformStyle('perspective(1200px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)');
  };

  const dynamicShadow = isActive && glowColor
    ? `0 22px 45px -16px rgba(0,0,0,0.8), 0 0 28px -4px ${glowColor}`
    : undefined;

  if (onClick) {
    return (
      <button
        ref={cardRef as unknown as React.RefObject<HTMLButtonElement>}
        type="button"
        onClick={onClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        aria-label={ariaLabel}
        aria-pressed={ariaPressed}
        style={{
          transform: transformStyle,
          boxShadow: dynamicShadow,
        }}
        className={`glass-card tilt-card w-full cursor-pointer rounded-2xl text-left transition ${className}`}
      >
        {children}
      </button>
    );
  }

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: transformStyle,
        boxShadow: dynamicShadow,
      }}
      className={`glass-card tilt-card rounded-2xl ${className}`}
    >
      {children}
    </div>
  );
};
