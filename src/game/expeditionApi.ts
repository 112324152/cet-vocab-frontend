import type {
  ExpeditionBlueprint,
  ExpeditionRunPayload,
  ExpeditionSummary,
} from './expedition'

async function errorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { message?: string; error?: string }
    return data.message || data.error || `请求失败（HTTP ${response.status}）`
  } catch {
    return `请求失败（HTTP ${response.status}）`
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init)
  if (!response.ok) {
    throw new Error(await errorMessage(response))
  }
  return (await response.json()) as T
}

export async function fetchExpeditionBlueprint(): Promise<ExpeditionBlueprint> {
  const data = await request<ExpeditionBlueprint>('/api/expedition/blueprint')
  return { targets: Array.isArray(data.targets) ? data.targets : [] }
}

export function fetchExpeditionSummary(): Promise<ExpeditionSummary> {
  return request<ExpeditionSummary>('/api/expedition/summary')
}

export function submitExpeditionRun(
  payload: ExpeditionRunPayload,
): Promise<ExpeditionSummary> {
  return request<ExpeditionSummary>('/api/expedition/runs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}
