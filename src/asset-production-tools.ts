import { z } from 'zod/v4';
import { selectionFields } from './animation-selection-schema.js';
import type { VfxProjectRegister } from './vfx-project-tools.js';

/** Shared hosted/npm contract: assets are discovered independently of game modules. */
export function registerAssetProductionTools(register: VfxProjectRegister, options: { apiUrl: string; getApiKey: () => string | null | undefined }, schema: typeof z = z) {
  const origin = options.apiUrl.replace(/\/$/, '');
  const workspace = schema.string().max(100).optional().describe('Authorized workspace; defaults to the connected workspace.');
  const result = (data: Record<string, unknown>) => ({ content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }], structuredContent: data });
  async function request(path: string, workspaceId: unknown, method = 'GET', body?: unknown, tool?: string) {
    const key = options.getApiKey(); if (!key) throw Error('GripForge API key required.');
    // `x-gripforge-tool` names the calling tool in the server's search log (asset_searches).
    const response = await fetch(origin + '/api/v1/' + path, { method, headers: { 'x-api-key': key, 'x-gripforge-client': 'mcp', ...(tool ? { 'x-gripforge-tool': tool } : {}), ...(body ? { 'content-type': 'application/json' } : {}), ...(typeof workspaceId === 'string' ? { 'x-workspace-id': workspaceId } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(60000) });
    const data = await response.json() as Record<string, unknown>;
    if (!response.ok) throw Error(String(data.error ?? `HTTP ${response.status}`));
    return data;
  }
  const wrap = (run: (args: Record<string, unknown>) => Promise<Record<string, unknown>>) => async (args: Record<string, unknown>) => {
    try { return result(await run(args)); }
    catch (e) { return { isError: true, content: [{ type: 'text' as const, text: e instanceof Error ? e.message : String(e) }] }; }
  };
  register('gripforge_generate_weapon_catalog', {
    title: 'Generate a weapon catalogue',
    description: 'Plan then manufacture 1–64 original static weapon models using the existing Meshy PBR pipeline. plan is free and returns an exact aggregate quote and plan_hash. build requires that hash, an explicit budget covering the quote and a stable idempotency_key. One durable job, two bounded fabrication lanes, per-weapon checkpoints and billing; cancellation/retry preserves finished work and provider task IDs. Results remain private work assets. Inspect geometry, textures and actual renderer output before publishing. Does not create attack/reload animations, grip bindings, or flexible-chain physics. Poll gripforge_generation_read; result.items contains Library IDs and Studio links.',
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    inputSchema: {
      stage: schema.enum(['plan','build']), workspace_id: workspace,
      entries: schema.array(schema.object({ key: schema.string().regex(/^[a-z0-9][a-z0-9_-]{0,47}$/), name: schema.string().min(1).max(160), prompt: schema.string().min(3).max(2000).describe('The weapon to model, up to 2000 characters accepted. The catalogue is made by Meshy text-to-3D: a description longer than its room (about 680 characters) is refused by name (prompt_too_long_for_provider) at the plan, never cut; gripforge_generate_weapon with provider "gpu" takes the 2000.'), subtype: schema.string().min(1).max(60), style: schema.enum(['gun','melee','shield','staff']).optional(), polycount: schema.number().int().min(500).max(20000).optional(), tags: schema.array(schema.string().min(1).max(60)).max(16).optional() }).strict()).min(1).max(64),
      plan_hash: schema.string().regex(/^[a-f0-9]{64}$/).optional(),
      budget: schema.object({ credits: schema.number().nonnegative().optional(), usd: schema.number().nonnegative().optional() }).strict().optional(),
      idempotency_key: schema.string().regex(/^[a-zA-Z0-9_.:-]{8,160}$/).optional(),
    },
  }, wrap(args => request('weapons/catalog', args.workspace_id, 'POST', args)));
  register('gripforge_generation_quote', {
    title: 'Estimate generation usage before spending',
    description: 'Free quote for a model, concept, texture, rig or animation. Reports the account funding mode, available balance and estimated operation cost. A subscription combines AI and paid asset generation in one monthly limit without also charging generation credits. Quote every missing role, propose the plan, and obtain a generation budget before submitting paid jobs. Estimates cover one operation, not the full concept/rig/review pipeline.',
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: { kind: schema.enum(['model','concept','texture','rig','animation']), provider: schema.enum(['meshy','tripo','compute','xai','openai']).optional(), count: schema.number().int().min(1).max(20).optional(),
      source: schema.enum(['image', 'text']).optional().describe('provider compute: text = four images first (then the 3D when one is validated), image = image → 3D (default)'),
      auto_pick: schema.boolean().optional().describe('provider compute, source text: images + 3D in one (first image taken)'), workspace_id: workspace },
  }, wrap(args => {
    const params = new URLSearchParams({ kind: String(args.kind), count: String(args.count ?? 1) });
    if (args.provider) params.set('provider', String(args.provider));
    if (args.provider === 'compute' && args.source) params.set('source', String(args.source));
    if (args.provider === 'compute' && args.auto_pick === true) params.set('auto_pick', '1');
    return request(`generation-quote?${params}`, args.workspace_id);
  }));
  register('gripforge_asset_search', {
    title: 'Search workspace and Community assets',
    description: 'Search actual asset models, materials and animations, independently of Game Kit modules. Returns provenance, import requirements and Library ids. Results are ranked best first by fitness for a GripForge game (score/100, grade A–D, reasons: triangle budget for the target, rigged and clean rig, clips, empty-handed characters, attachable weapons, classified, file size, adoption); `best` is the top pick across sources. Prefer grade A/B; read the reasons before choosing a C/D. Search both sources before manufacturing missing roles. For animations, use motionTags to shortlist packs, then call gripforge_animation_select with the required states and clip tags. An empty kit search does not mean there are no assets. Search is free; never substitutes proxy geometry for finished models. In a Game Kit project, use it to fill what gripforge_game_audit reports missing (a creature slot gets ranked proposals from gripforge_gamekit_creatures; a character without clips is animated, not left idle).',
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      q: schema.string().max(200).describe('Visual role or style, e.g. sci-fi turret, rock, soldier.'),
      kind: schema.enum(['character','fps-arms','enemy','creatures','weapon','equipment','prop','vehicle','texture','skybox','vfx','animation','audio','kit','hud']).optional().describe('Optional asset kind. `vehicle` = props qualified vehicle (cars, karts, bikes). `hud` = interface assets: pictures, and asset HUDs (web component packages .gfhud.zip with typed props; each result says its props, permissions and compatibility). A single plain word in q matches whole words only (car does not return carbine or carrot).'),
      label: schema.enum(['official','verified','community','recommended']).optional().describe('Only assets with this label. Labels are never self-declared, set by a site administrator only: official = designated by GripForge with a stable name; verified = checked by the team; recommended = the default a kit recommends for one of its slots.'),
      subtype: schema.string().max(40).optional().describe('Optional qualification inside the kind, e.g. vehicle, boot, door.'),
      source: schema.enum(['workspace','community','both']).optional().describe('Defaults to both.'),
      limit: schema.number().int().min(1).max(48).optional().describe('Results per source; default 12.'),
      offset: schema.number().int().min(0).max(10000).optional().describe('Pagination offset per source; default 0.'),
      target: schema.enum(['mobile','desktop']).optional().describe('Platform the game ships on: sets the triangle and file budgets of the rank. Defaults to mobile.'),
      sort: schema.enum(['rank','newest']).optional().describe('rank (default): best fit first; newest: most recent first.'),
      workspace_id: workspace,
    },
  }, wrap(async args => {
    const limit = Number(args.limit ?? 12), offset = Number(args.offset ?? 0);
    const target = args.target === 'desktop' ? 'desktop' : 'mobile';
    const qs = new URLSearchParams({ q: String(args.q ?? ''), limit: String(limit), offset: String(offset), sort: args.sort === 'newest' ? 'newest' : 'rank', target, match: 'word' });
    if (args.kind) qs.set('kind', String(args.kind));
    if (args.subtype) qs.set('subtype', String(args.subtype));
    if (args.label) qs.set('label', String(args.label));
    const sources = args.source === 'workspace' ? ['workspace'] : args.source === 'community' ? ['community'] : ['workspace','community'];
    const data = await Promise.all(sources.map(async source => {
      const response = await request(`${source === 'workspace' ? 'library' : 'community'}?${qs}`, args.workspace_id, 'GET', undefined, 'gripforge_asset_search');
      const items = (Array.isArray(response.items) ? response.items : []).slice(0, limit) as Record<string, unknown>[];
      return { source, total: response.total ?? items.length, items: items.map(item => {
        const meta = (item.meta && typeof item.meta === 'object' ? item.meta : {}) as Record<string, unknown>;
        const rank = (item.rank && typeof item.rank === 'object' ? item.rank : null) as { score?: number; grade?: string; reasons?: Array<{ code: string; points: number; note: string }> } | null;
        const hud = meta.media === 'package' && meta.hud && typeof meta.hud === 'object' ? meta.hud as Record<string, unknown> : null;
        return { id: item.id, name: item.name, kind: item.kind, filename: item.filename, source, labels: Array.isArray(item.labels) ? item.labels : [],
          ...(hud ? { hud: { id: hud.id, version: hud.version, layer: hud.layer, valid: hud.valid, props: hud.props, values: hud.values, triggers: hud.triggers, permissions: hud.permissions, compat: hud.compat } } : {}),
          score: rank?.score ?? null, grade: rank?.grade ?? null, reasons: (rank?.reasons ?? []).slice(0, 5).map(r => `${r.points > 0 ? '+' : ''}${r.points} ${r.note}`),
          ...(Array.isArray(item.motionTags) ? { motionTags: item.motionTags } : {}), triangles: meta.triangles, tags: meta.tags, rigged: meta.rigged, placeholder: meta.placeholder === true || /proxy_|volume de travail/i.test(String(item.filename) + ' ' + String(item.name)),
          next: source === 'community' ? 'gripforge_asset_clone, then gripforge_library_pull' : 'gripforge_library_get / gripforge_library_pull',
        };
      }) };
    }));
    // The top pick across sources; a workspace copy wins a tie (no credit to take it).
    const best = data.flatMap(d => d.items).filter(i => typeof i.score === 'number' && !i.placeholder)
      .sort((a, b) => (b.score as number) - (a.score as number) || (a.source === 'workspace' ? -1 : 1))[0] ?? null;
    return { target, best, results: data, note: 'Ranked for a GripForge game (see reasons). Inspect suitability and textures/animations before importing. Downloads alone are not runtime integration.' };
  }));
  register('gripforge_animation_select', {
    title: 'Match gameplay states to playable animation clips',
    description: 'Compare up to eight accessible Library models or animation packs by the states their real clips cover. Returns the best pack and a gripforge.animation.table/1 with exact clip names. For local core.animation games call registerTable(name, table), then setTable(entity, name) and emit the requested states. For hosted games pass bind to save matches on an already-bound model. Missing or ambiguous motions are listed. No generation or purchase.',
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: { ...selectionFields(schema), workspace_id: workspace },
  }, wrap(({ workspace_id, ...body }) => request('animations/select', workspace_id, 'POST', body, 'gripforge_animation_select')));
  register('gripforge_asset_clone', {
    title: 'Copy a Community asset to the workspace',
    description: 'Copy a published Community asset into the connected workspace. Assets and armor sets are free by default. Only an explicit creator price is charged, using paid credits. Repeated takes are not billed again but may create another copy: reuse an existing workspace id when possible. Returns the private Library item and signed file URL. Download it with gripforge_library_pull, then import into the actual game.',
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    inputSchema: { id: schema.string().regex(/^lib_[A-Za-z0-9_-]+$/).describe('Published Community Library id.'), workspace_id: workspace },
  }, wrap(args => request(`community/${encodeURIComponent(String(args.id))}/clone`, args.workspace_id, 'POST')));
}

/** 202 response: do not strip job ids or misrepresent a queued model as a Library item. */
export function assetGenerationOutput(schema: typeof z = z) {
  return schema.object({
    job: schema.string().optional(), job_id: schema.string().optional(), status: schema.string().optional(), stage: schema.string().optional(),
    status_url: schema.string().optional(), studio_url: schema.string().optional(), library_url: schema.string().optional(),
    item: schema.record(schema.string(), schema.unknown()).optional(), provider: schema.string().optional(), notes: schema.array(schema.string()).optional(),
  }).passthrough();
}

/**
 * Le verdict « game-ready » d'un item (`meta.gameReady`) et son collider (`meta.collider`) en lignes lisibles,
 * placées avant le JSON par `gripforge_library_get` (client npm et MCP hébergé). Chaîne vide sans verdict.
 */
export function gameReadyLines(meta: Record<string, unknown> | null | undefined): string {
  if (!meta || typeof meta !== 'object') return '';
  const gr = meta.gameReady as { ready?: boolean; missing?: unknown[]; checks?: Record<string, unknown> } | undefined;
  const collider = meta.collider as { kind?: string; triangles?: number } | undefined;
  const lines: string[] = [];
  if (gr && typeof gr === 'object') {
    lines.push(`game-ready: ${gr.ready ? 'YES' : 'NO'}${Array.isArray(gr.missing) && gr.missing.length ? ` — missing: ${gr.missing.join(', ')}` : ''}`);
    if (gr.checks && typeof gr.checks === 'object') {
      lines.push(`checks: ${Object.entries(gr.checks).map(([k, v]) => `${k}=${v && typeof v === 'object' && 'ok' in v ? String((v as { ok: unknown }).ok) : JSON.stringify(v)}`).join(' · ')}`);
    }
  }
  if (collider && typeof collider === 'object') lines.push(`collider: ${collider.kind ?? '?'}, ${collider.triangles ?? '?'} triangles (sidecar collider)`);
  return lines.length ? lines.join('\n') + '\n\n' : '';
}
