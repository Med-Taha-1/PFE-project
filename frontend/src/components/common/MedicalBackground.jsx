import { useEffect, useRef } from "react";

const ICONS = [
  (s) => `<svg width="${s * 2.2}" height="${s}" viewBox="0 0 44 20" fill="none"><ellipse cx="22" cy="10" rx="20" ry="9" stroke="#1a6fa3" stroke-width="1.4" opacity="0.25"/><line x1="2" y1="10" x2="42" y2="10" stroke="#1a6fa3" stroke-width="1.4" opacity="0.25"/></svg>`,
  (s) => `<svg width="${s * 0.55}" height="${s}" viewBox="0 0 18 34" fill="none"><rect x="1.5" y="1.5" width="15" height="31" rx="7.5" stroke="#0e9e8e" stroke-width="1.4" opacity="0.25"/><line x1="1.5" y1="17" x2="16.5" y2="17" stroke="#0e9e8e" stroke-width="1.4" opacity="0.25"/></svg>`,
  (s) => `<svg width="${s}" height="${s}" viewBox="0 0 26 26" fill="none"><rect x="10" y="1" width="6" height="24" rx="3" fill="#1a6fa3" opacity="0.14"/><rect x="1" y="10" width="24" height="6" rx="3" fill="#1a6fa3" opacity="0.14"/></svg>`,
  (s) => `<svg width="${s}" height="${s}" viewBox="0 0 30 30" fill="none"><path d="M7 4C7 4 3 8 3 13C3 18 7 21 12 21C17 21 21 18 21 13" stroke="#0e9e8e" stroke-width="1.4" stroke-linecap="round" fill="none" opacity="0.28"/><circle cx="22" cy="22" r="4" stroke="#0e9e8e" stroke-width="1.4" fill="none" opacity="0.28"/><line x1="21" y1="13" x2="21" y2="18" stroke="#0e9e8e" stroke-width="1.4" stroke-linecap="round" opacity="0.28"/></svg>`,
  (s) => `<svg width="${s * 0.8}" height="${s}" viewBox="0 0 24 30" fill="none"><path d="M8 2L8 13L2 25C2 27 5 29 12 29C19 29 22 27 22 25L16 13L16 2Z" stroke="#1a6fa3" stroke-width="1.4" fill="none" opacity="0.2"/><line x1="8" y1="2" x2="16" y2="2" stroke="#1a6fa3" stroke-width="1.4" stroke-linecap="round" opacity="0.2"/></svg>`,
  (s) => `<svg width="${s}" height="${s}" viewBox="0 0 36 36" fill="none"><circle cx="18" cy="18" r="5" stroke="#0e9e8e" stroke-width="1.4" fill="none" opacity="0.26"/><circle cx="5" cy="10" r="3" stroke="#0e9e8e" stroke-width="1.2" fill="none" opacity="0.2"/><circle cx="31" cy="10" r="3" stroke="#0e9e8e" stroke-width="1.2" fill="none" opacity="0.2"/><circle cx="5" cy="26" r="3" stroke="#1a6fa3" stroke-width="1.2" fill="none" opacity="0.2"/><circle cx="31" cy="26" r="3" stroke="#1a6fa3" stroke-width="1.2" fill="none" opacity="0.2"/><line x1="13" y1="14" x2="8" y2="12" stroke="#0e9e8e" stroke-width="1" opacity="0.16"/><line x1="23" y1="14" x2="28" y2="12" stroke="#0e9e8e" stroke-width="1" opacity="0.16"/><line x1="13" y1="22" x2="8" y2="24" stroke="#1a6fa3" stroke-width="1" opacity="0.16"/><line x1="23" y1="22" x2="28" y2="24" stroke="#1a6fa3" stroke-width="1" opacity="0.16"/></svg>`,
];

export default function MedicalBackground() {
  const ref = useRef(null);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    const items = [];
    for (let i = 0; i < 18; i++) {
      const el = document.createElement("div");
      const size = 20 + Math.random() * 18;
      el.innerHTML = ICONS[i % ICONS.length](size);
      el.style.cssText = `
        position: absolute;
        left: ${Math.random() * 100}%;
        animation: medFloat ${14 + Math.random() * 16}s linear ${-Math.random() * 20}s infinite;
        opacity: 0;
        pointer-events: none;
      `;
      container.appendChild(el);
      items.push(el);
    }
    return () => items.forEach((el) => el.remove());
  }, []);

  return (
    <>
      <style>{`
        @keyframes medFloat {
          0%   { transform: translateY(105vh) rotate(0deg);   opacity: 0; }
          6%   { opacity: 1; }
          94%  { opacity: 0.5; }
          100% { transform: translateY(-12vh) rotate(300deg); opacity: 0; }
        }
      `}</style>
      <div
        ref={ref}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          overflow: "hidden",
          pointerEvents: "none",
        }}
      />
    </>
  );
}