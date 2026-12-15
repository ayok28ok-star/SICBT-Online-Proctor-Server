export const TOKEN_RELEASE_INTERVAL_MINUTES = 15;

export function generateExamToken(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 6; i += 1) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function getTokenRemainingSeconds(
  tokenReleasedAt?: string,
  intervalMinutes = TOKEN_RELEASE_INTERVAL_MINUTES
): number {
  const totalSec = Math.max(1, intervalMinutes) * 60;
  if (!tokenReleasedAt) return totalSec;
  const releasedMs = new Date(tokenReleasedAt).getTime();
  if (Number.isNaN(releasedMs)) return totalSec;
  const elapsedSec = Math.max(0, Math.floor((Date.now() - releasedMs) / 1000));
  return Math.max(0, totalSec - elapsedSec);
}

export function formatTokenCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
