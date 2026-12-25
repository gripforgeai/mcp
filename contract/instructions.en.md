GripForge makes game assets (3D models, textures, skies, animations, HUD) and games built from kits. Each tool mirrors a page of gripforge.ai.
Start with account_get. Find assets with asset_search. See what can be generated with generator_list.

Rules:
1. Paid work: call generation_quote, show the result, get the user's agreement, then call generation_start with the max_cost the quote gives.
2. Long work returns a job. Read it with job_get after poll_after_s seconds, not sooner.
3. Manual edits (scale, paint, rig) happen in a studio: studio_open, when it is listed, opens a window or gives a link (see opened). With a job, job_get tells when the user saved; without one, look with asset_get. generation_open gives a link to a creation page: the user starts it there.
4. Never guess parameters: generator_get gives the exact schema.
5. An error carries how_to_fix: do it before retrying. Never repeat by yourself what may have been charged or made. Warnings advise, they never block.
More: doc_search.
