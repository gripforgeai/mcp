---
name: gripforge-credits
description: "Read what pays a GripForge generation and manage it: weekly usage of the subscription, included creations, purchased credits, what pays first, the warning threshold. Use when the user asks how much is left, what a generation will cost, why a start asks for a confirmation, or wants credits to pay first."
---

# Read and manage what pays a generation

Say what pays, warn when the weekly usage runs low, change what pays first only when the user asks.

> **Planned.** Not available yet: `account_update`. A step that calls one of them can only be done once the tool is in your list.

Three reserves may pay a generation: the weekly usage of the subscription, the included creations, and the purchased credits. The server chooses, in the order that the account set. An agent never buys anything and asks for no quote: `generation_start` itself says when a cost must be confirmed.

## Steps

1. Read the account. `credits.pays` is the first reserve that is not empty, `spend_first` the order, `usage_percent` the part of the weekly usage already used, `units` the included creations left, `balance` the purchased credits when the account shows them. `blocked_reason` says why an account can only read.

   ```json
   {
     "tool": "account_get",
     "arguments": {}
   }
   ```

2. Tell it in the words of the account. The weekly usage is a percentage, never a number of credits. Included creations are "left of total". The usage starts again from zero at `week_ends_at`.

3. Start generations as `mcp/guides/generate` says: while the weekly usage pays, ask nothing; when credits or an included creation would pay, the answer announces the cost and waits for a yes.

4. When an answer carries the warning `credits.quota_near`, tell the user the percentage used. Nothing is blocked: once it is used up, the other reserves pay, and each start then waits for their yes.

5. **Only after a clear yes from the user, for this exact action.** Change what pays first, or the part of the usage from which the warning is given (`alert_percent`), only when the user explicitly asks for it. Never to work around an empty reserve. It applies to the whole account, in every space; a generation already started keeps its setting. Nothing is bought or charged.

   ```json
   {
     "tool": "account_update",
     "arguments": {
       "spend_first": "credits"
     }
   }
   ```

## What stays on the site

Buying credits, taking or changing a subscription and paying are done by the user, on the site: give them `buy_url`. When nothing can pay, the answer is `credits.cannot_pay`: nothing was started, give the user the message and its link.

The server holds the latest version of this text: read it with `doc_get`, `doc_id` `mcp/guides/credits`, when a tool answers something this text does not expect. No price is written here: the answers tell what a start costs.
