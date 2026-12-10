import type { HealthResponse } from '@quarry/contracts';

const apiUrl = process.env.API_URL ?? 'http://localhost:3001';

export async function getHealth(): Promise<HealthResponse | null> {
  try {
    const response = await fetch(`${apiUrl}/api/health`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(2_500),
    });

    if (!response.ok) return null;

    return (await response.json()) as HealthResponse;
  } catch {
    return null;
  }
}
