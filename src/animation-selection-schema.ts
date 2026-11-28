import { z } from 'zod/v4';
export { z };

export function motionInput(schema: typeof z = z) {
  return schema.object({
    state: schema.string().trim().min(1).max(64).describe('Exact state emitted by the game.'),
    tags: schema.array(schema.string().trim().min(1).max(64)).min(1).max(12).optional().describe('All these clip tags must match, e.g. fire, conjure, charge.'),
    loop: schema.boolean().optional(),
    clip: schema.string().min(1).max(128).optional().describe('Exact playable clip for an explicit choice.'),
  }).strict();
}

export function selectionFields(schema: typeof z = z) {
  return {
    items: schema.array(schema.string().regex(/^lib_[A-Za-z0-9_-]+$/)).min(1).max(8).describe('Candidate Library IDs from asset search, in preference order.'),
    actions: schema.array(motionInput(schema)).min(1).max(64),
    bind: schema.object({ project_id: schema.string().min(1).max(120), slot: schema.string().min(1).max(200) }).strict().optional()
      .describe('Save the selected rows on this already-bound project slot or slot:variant. Omit to compare only.'),
  };
}
