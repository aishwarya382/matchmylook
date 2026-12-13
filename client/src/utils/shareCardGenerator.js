/**
 * Generates an Instagram Story-sized (1080x1920) shareable PNG card
 * with the MatchMyLook branding and outfit summary.
 */
export const exportOutfitStoryCard = ({ title, occasion, picks = [] }) => {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');

  // Warm cream background
  ctx.fillStyle = '#FAF6F0';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Deep maroon header band
  ctx.fillStyle = '#5C1A2A';
  ctx.fillRect(0, 0, canvas.width, 280);

  ctx.fillStyle = '#FAF6F0';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('MATCH MY LOOK', 80, 145);
  ctx.font = '32px sans-serif';
  ctx.fillText(occasion || 'Curated Outfit', 80, 210);

  // Title
  ctx.fillStyle = '#1C1917';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText(title || 'My Styled Look', 80, 400);

  // Picks list
  let y = 520;
  picks.slice(0, 5).forEach((pick) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(80, y, 920, 180);
    ctx.strokeStyle = '#E7E5E4';
    ctx.lineWidth = 2;
    ctx.strokeRect(80, y, 920, 180);

    ctx.fillStyle = '#5C1A2A';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(pick.name || '', 120, y + 70);

    ctx.fillStyle = '#57534E';
    ctx.font = '28px sans-serif';
    ctx.fillText(`${pick.color || ''} ${pick.estimatedPriceInr ? `• ₹${pick.estimatedPriceInr}` : ''}`, 120, y + 125);
    y += 220;
  });

  // Footer
  ctx.fillStyle = '#78716C';
  ctx.font = '28px sans-serif';
  ctx.fillText('Styled with MatchMyLook', 80, 1820);

  const link = document.createElement('a');
  link.download = 'matchmylook-story.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
};
