---
name: gripforge-team
description: "Manage the team of a GripForge space: list its members and invitations, invite someone by e-mail, change a role, remove a member or cancel an invitation. Use when the user asks who is in their space, or to invite, add, promote or remove a person."
---

# Manage the team of a space

Read the team, then invite, change a role or remove someone: a preview first, then a clear yes each time.

> **Planned.** Not available yet: `member_delete`, `member_list`, `member_save`. A step that calls one of them can only be done once the tool is in your list.

A space has one owner, admins who manage its members, and members who use it. Whoever is in the space can use every asset of it. Change a team only when the user asks for it, one change at a time: `member_save` and `member_delete` work in two steps, and each change waits for its own yes. The key needs the scope `team`.

## Steps

1. Read the team: `members` with their role, and `invitations` still open. `can_manage` says whether the account of the key may change the team: when it is false, say so and change nothing. The answer holds the e-mail addresses of other people: use them only for what the user asks. The spaces of the user are in `account_get`.

   ```json
   {
     "tool": "member_list",
     "arguments": {}
   }
   ```

2. Ask the user who, and which role: `admin` manages the name, the members and the invitations of the space, `member` uses it. Never guess an e-mail address: a wrong one opens the space to a stranger.

3. Invite, first step: without `confirm` nothing is done and no e-mail leaves. The answer says what would change, and gives a `confirm`.

   ```json
   {
     "tool": "member_save",
     "arguments": {
       "email": "$fixture.guestEmail",
       "role": "member"
     }
   }
   ```

4. **Only after a clear yes from the user, for this exact action.** Show that preview to the user. Then call again with the same arguments and that `confirm`: a real e-mail leaves, with a link that works 7 days. One yes covers one change.

   ```json
   {
     "tool": "member_save",
     "arguments": {
       "email": "$fixture.guestEmail",
       "role": "member",
       "confirm": "$fixture.inviteConfirm"
     }
   }
   ```

5. Remove a member, first step: the answer says who would be removed. Nothing is done.

   ```json
   {
     "tool": "member_delete",
     "arguments": {
       "member_id": "$fixture.member"
     }
   }
   ```

6. **Only after a clear yes from the user, for this exact action.** Show it to the user, then call again with that `confirm`. The member loses access to the space at once.

   ```json
   {
     "tool": "member_delete",
     "arguments": {
       "member_id": "$fixture.member",
       "confirm": "$fixture.removeConfirm"
     }
   }
   ```

7. If the team changed between the preview and the yes, nothing is done (`workspace.team_changed`): a new preview, a new yes. After an answer that is lost (`tool.outcome_unknown`), read the team before anything else: the e-mail may have left.

   ```json
   {
     "tool": "member_list",
     "arguments": {}
   }
   ```

`$fixture.…` stands for a value read in an answer before, such as an identifier, or given by the user: never a value to guess.

## What stays on the site

Leaving a space, or giving it to someone else, and changing one's own role are done by the user, on the site: the refusals `workspace.owner_locked` and `workspace.member_self` give the address of the page. The owner is never removed. A key only has the scope `team` when its owner ticked it: without it the answer is `auth.scope`, and keys are managed on the site, by the user.

## Other changes

Each one is a preview, then the same call with `confirm` after a clear yes.

| To | Call |
| --- | --- |
| change a role | `member_save` with `member_id` and `role` |
| send an invitation again | `member_save` with `invitation_id`: a new link leaves, the old one stops working |
| cancel an invitation | `member_delete` with `invitation_id` |

One change per call: `email`, `member_id` and `invitation_id` never go together. Only the owner or an admin changes the team: otherwise the answer is `workspace.forbidden`, whatever the key.

The server holds the latest version of this text: read it with `doc_get`, `doc_id` `mcp/guides/team`, when a tool answers something this text does not expect. No price is written here: the answers tell what a start costs.
