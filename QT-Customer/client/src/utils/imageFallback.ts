export const getProductPlaceholder = (name?: string): string => {
  const initial = (name?.trim()?.[0] || 'Q').toUpperCase();
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fff7ed"/>
          <stop offset="100%" stop-color="#fef3c7"/>
        </linearGradient>
      </defs>
      <rect width="400" height="400" rx="24" fill="url(#bg)"/>
      <circle cx="200" cy="175" r="56" fill="#fed7aa"/>
      <text x="200" y="193" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="48" font-weight="800" fill="#ea580c">${initial}</text>
      <text x="200" y="275" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700" fill="#9a3412">QT CUSTOMER</text>
      <text x="200" y="302" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="13" fill="#78716c">Chưa cập nhật ảnh</text>
    </svg>
  `;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

export const resolveProductImage = (images?: string[], name?: string): string => {
  const first = images?.find((url) => {
    if (typeof url !== 'string') return false;
    const trimmed = url.trim();
    return (
      trimmed.startsWith('/images/') ||
      (trimmed.startsWith('http') && trimmed.includes('.') && !trimmed.includes('example.com')) ||
      (trimmed.startsWith('data:image/') && trimmed !== 'data:image/jpeg;base64')
    );
  });
  return first || getProductPlaceholder(name);
};