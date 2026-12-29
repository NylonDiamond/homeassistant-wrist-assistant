// Join rooms in the map editor: two rooms that run beside each other made one,
// for a split that was a mistake or a scan that took one room for two. It is
// on a room's card, in its More menu on the plan, and on the card of a wall
// between two rooms. The picked room keeps its name and area.

import { type TemplateResult, html } from "lit";
import { homeMapRoomsBeside, joinRooms } from "./edit-ops.js";
import { hmeHint } from "./editor-parts.js";
import type { HomeMapEditorContext } from "./editor-mode.js";
import { type HomeMapRoom, homeMapRoomName } from "./model.js";

export const HOME_MAP_JOIN_FAILED = "These two cannot be one room: together they go round a space that is in neither.";

/** Join `other` into `room`, which stays picked. */
export function homeMapJoinWith(ctx: HomeMapEditorContext, room: HomeMapRoom, other: HomeMapRoom): void {
  if (!ctx.apply((d) => joinRooms(d, room.id, other.id), { select: { kind: "room", roomId: room.id } })) ctx.note("err", HOME_MAP_JOIN_FAILED);
}

/** The button that joins `other` into `room`. */
export function homeMapJoinButton(ctx: HomeMapEditorContext, room: HomeMapRoom, other: HomeMapRoom): TemplateResult {
  return html`<button type="button" class="hme-tb" title=${`Makes the two one room, named ${homeMapRoomName(room)}`}
    @click=${() => homeMapJoinWith(ctx, room, other)}>Join with ${homeMapRoomName(other)}</button>`;
}

/** The rooms beside `room`, each with its button; undefined for a room that
 * stands alone. */
export function homeMapJoinRows(ctx: HomeMapEditorContext, room: HomeMapRoom): TemplateResult | undefined {
  const beside = homeMapRoomsBeside(ctx.floor, room);
  if (beside.length === 0) return undefined;
  return html`${beside.map((other) => html`<div class="hme-row-end">${homeMapJoinButton(ctx, room, other)}</div>`)}
    ${hmeHint(`Makes two rooms one, as before a split. The wall between them goes, with its doors. The room stays ${homeMapRoomName(room)} and keeps everything that is in both.`)}`;
}
