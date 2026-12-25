GripForge makes game assets (3D models, textures, skies, animations, HUD) and games built from kits. Each tool mirrors a page of gripforge.ai.
Start with account_get. Find assets with asset_search. See what can be generated with generator_list.

Rules:
1. Paid work: call generation_quote, show the result, get the user's agreement, then call generation_start with the max_cost the quote gives.
2. Long work returns a job. Read it with job_get after poll_after_s seconds, not sooner.
3. Manual edits (scale, paint, rig) happen in a studio: studio_open gives a link. With a job, job_get tells when the user saved; without one, look with asset_get. generation_open does the same for a creation page: the user starts it there.
4. Never guess parameters: generator_get gives the exact schema.
5. An error carries how_to_fix: do it before retrying. Never repeat by yourself what may have been charged or made. Warnings advise, they never block.
6. What pays (subscription, included creations, credits) is the choice of the user: change it only when the user explicitly asks, never to work around an empty allowance.
More: doc_search.
