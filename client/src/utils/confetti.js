/**
 * Lightweight zero-dependency confetti burst for 90%+ match celebrations.
 */
export const triggerMatchConfetti = () => {
  if (typeof document === 'undefined') return;
  const colors = ['#5C1A2A', '#C49A6C', '#10B981', '#F59E0B'];
  const container = document.createElement('div');
  container.style.cssText =
    'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:9999;';
  document.body.appendChild(container);

  for (let i = 0; i < 36; i += 1) {
    const piece = document.createElement('span');
    const left = Math.random() * 100;
    const delay = Math.random() * 0.25;
    piece.style.cssText = `
      position:absolute;top:-10px;left:${left}%;width:8px;height:12px;
      background:${colors[i % colors.length]};border-radius:2px;
      animation:fall 1.6s ease-out ${delay}s forwards;
    `;
    container.appendChild(piece);
  }

  setTimeout(() => container.remove(), 2000);
};
