/**
 * @soulid/registry-client
 * Typed SDK for the SOUL ID registry API.
 */

export interface SoulDocument {
  soul_id: string
  name: string
  archetype?: string
  purpose?: string
  values?: string[]
  capabilities?: string[]
  memory?: Record<string, unknown>
  lineage?: Record<string, unknown>
  owner?: Record<string, unknown>
  signature?: Record<string, unknown>
  trust?: Record<string, unknown>
  runtime_hints?: Record<string, unknown>
  storage?: Record<string, unknown>
  did?: Record<string, unknown>
  anchors?: Record<string, unknown>
  [key: string]: unknown
}

export interface ListOptions {
  archetype?: string
  owner?: string
  q?: string
  limit?: number
  offset?: number
}

export interface ListResult {
  items: SoulDocument[]
  total: number
  limit: number
  offset: number
}

export interface PublishResult {
  ok: boolean
  soul_id: string
}

export interface DeleteResult {
  ok: boolean
}

export interface HealthResult {
  status: string
  [key: string]: unknown
}

export class RegistryClient {
  private baseUrl: string
  private apiKey?: string

  constructor(options?: { baseUrl?: string; apiKey?: string }) {
    this.baseUrl = options?.baseUrl?.replace(/\/$/, '') ?? 'https://registry.soulid.io'
    this.apiKey  = options?.apiKey
  }

  private async request<T>(
    path: string,
    options: RequestInit = {}
  ): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    }
    if (this.apiKey) {
      headers['Authorization'] = `Bearer ${this.apiKey}`
    }
    const res = await fetch(`${this.baseUrl}${path}`, { ...options, headers })
    if (!res.ok) {
      const body = await res.text()
      throw new Error(`Registry error ${res.status}: ${body}`)
    }
    return res.json() as Promise<T>
  }

  /** Check registry health */
  health(): Promise<HealthResult> {
    return this.request<HealthResult>('/health')
  }

  /**
   * Resolve a soul_id → Soul Document.
   * @example client.resolve('soulid:pedro-sre:v1:001')
   */
  resolve(soulId: string): Promise<SoulDocument> {
    return this.request<SoulDocument>(`/resolve/${encodeURIComponent(soulId)}`)
  }

  /**
   * List souls with optional filters.
   * @example client.list({ archetype: 'assistant', limit: 20 })
   */
  list(options: ListOptions = {}): Promise<ListResult> {
    const params = new URLSearchParams()
    if (options.archetype) params.set('archetype', options.archetype)
    if (options.owner)     params.set('owner', options.owner)
    if (options.q)         params.set('q', options.q)
    if (options.limit)     params.set('limit', String(options.limit))
    if (options.offset)    params.set('offset', String(options.offset))
    const qs = params.toString()
    return this.request<ListResult>(`/souls${qs ? '?' + qs : ''}`)
  }

  /**
   * Publish (create or update) a Soul Document. Requires apiKey.
   */
  publish(doc: SoulDocument): Promise<PublishResult> {
    if (!this.apiKey) throw new Error('apiKey required to publish')
    return this.request<PublishResult>('/publish', {
      method: 'POST',
      body: JSON.stringify(doc),
    })
  }

  /**
   * Delete a soul by soul_id. Requires apiKey.
   */
  delete(soulId: string): Promise<DeleteResult> {
    if (!this.apiKey) throw new Error('apiKey required to delete')
    return this.request<DeleteResult>(`/souls/${encodeURIComponent(soulId)}`, {
      method: 'DELETE',
    })
  }

  /**
   * Download a Soul Document pre-formatted for a specific runtime.
   * @param runtime - openclaw | codex | claude-code | gemini | aider | continue | cursor | raw
   */
  download(soulId: string, runtime: string): Promise<SoulDocument> {
    return this.request<SoulDocument>(
      `/download/${encodeURIComponent(soulId)}?runtime=${encodeURIComponent(runtime)}`
    )
  }
}

/** Convenience factory */
export function createClient(options?: { baseUrl?: string; apiKey?: string }): RegistryClient {
  return new RegistryClient(options)
}

export default RegistryClient
