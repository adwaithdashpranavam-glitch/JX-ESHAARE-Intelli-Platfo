import React from 'react';

interface JarvisHoloLogoProps {
  className?: string;
  size?: number;
  glow?: boolean;
}

export const JarvisHoloLogo: React.FC<JarvisHoloLogoProps> = ({
  className = '',
  size = 36,
  glow = true
}) => {
  return (
    <div 
      className={`relative flex items-center justify-center shrink-0 select-none group cursor-pointer ${className}`}
      style={{ width: size, height: size }}
      title="JARVIS-OS Sovereign Core Matrix"
    >
      {/* Outer ambient glow */}
      {glow && (
        <div 
          className="absolute inset-0 rounded-full bg-gradient-to-tr from-sky-500/20 via-indigo-500/20 to-emerald-500/20 blur-md opacity-75 group-hover:opacity-100 transition-opacity"
        />
      )}

      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full relative z-10 transition-transform duration-500 group-hover:scale-105"
      >
        <defs>
          <linearGradient id="jarvisRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="50%" stopColor="#818cf8" />
            <stop offset="100%" stopColor="#34d399" />
          </linearGradient>

          <linearGradient id="coreIrisGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#6366f1" />
          </linearGradient>

          <filter id="neonGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Outer Orbit Track (Satellite Ring) */}
        <circle
          cx="50"
          cy="50"
          r="44"
          stroke="url(#jarvisRingGrad)"
          strokeWidth="1.2"
          strokeDasharray="4 6"
          className="opacity-60"
        />

        {/* Orbit Satellite Beacons */}
        <circle cx="50" cy="6" r="2.2" fill="#38bdf8" filter="url(#neonGlow)" />
        <circle cx="94" cy="50" r="1.8" fill="#818cf8" />
        <circle cx="50" cy="94" r="2.2" fill="#34d399" filter="url(#neonGlow)" />
        <circle cx="6" cy="50" r="1.8" fill="#38bdf8" />

        {/* Middle Hexagonal / Neural Boundary */}
        <polygon
          points="50,15 80,32 80,68 50,85 20,68 20,32"
          stroke="white"
          strokeWidth="1"
          strokeOpacity="0.15"
          fill="none"
        />

        {/* Neural Network Lattice Nodes & Synaptic Connections */}
        <g stroke="#38bdf8" strokeWidth="0.8" strokeOpacity="0.4">
          <line x1="50" y1="28" x2="69" y2="39" />
          <line x1="69" y1="39" x2="69" y2="61" />
          <line x1="69" y1="61" x2="50" y2="72" />
          <line x1="50" y1="72" x2="31" y2="61" />
          <line x1="31" y1="61" x2="31" y2="39" />
          <line x1="31" y1="39" x2="50" y2="28" />

          {/* Internal Radii to Core */}
          <line x1="50" y1="50" x2="50" y2="28" strokeOpacity="0.7" />
          <line x1="50" y1="50" x2="69" y2="39" strokeOpacity="0.7" />
          <line x1="50" y1="50" x2="69" y2="61" strokeOpacity="0.7" />
          <line x1="50" y1="50" x2="50" y2="72" strokeOpacity="0.7" />
          <line x1="50" y1="50" x2="31" y2="61" strokeOpacity="0.7" />
          <line x1="50" y1="50" x2="31" y2="39" strokeOpacity="0.7" />
        </g>

        {/* Neural Vertices */}
        <circle cx="50" cy="28" r="2.5" fill="#38bdf8" />
        <circle cx="69" cy="39" r="2.5" fill="#818cf8" />
        <circle cx="69" cy="61" r="2.5" fill="#a78bfa" />
        <circle cx="50" cy="72" r="2.5" fill="#34d399" />
        <circle cx="31" cy="61" r="2.5" fill="#38bdf8" />
        <circle cx="31" cy="39" r="2.5" fill="#60a5fa" />

        {/* Core Arc Reactor / Quantum Iris */}
        <circle
          cx="50"
          cy="50"
          r="13"
          stroke="url(#jarvisRingGrad)"
          strokeWidth="1.8"
          fill="url(#coreIrisGrad)"
          fillOpacity="0.4"
          filter="url(#neonGlow)"
        />

        {/* Central Sovereign Singularity */}
        <circle cx="50" cy="50" r="4.5" fill="#ffffff" filter="url(#neonGlow)" />
        <circle cx="50" cy="50" r="2" fill="#38bdf8" />
      </svg>
    </div>
  );
};
