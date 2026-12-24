import { http } from "./http.js";

export function getAiConsent() {
  return http("/ai/consent");
}

export function grantAiConsent() {
  return http("/ai/consent", { method: "POST" });
}

export function revokeAiConsent() {
  return http("/ai/consent", { method: "DELETE" });
}

export function setBlockDraftsAllowed(allowed) {
  return http("/ai/consent/block-drafts", {
    method: "PUT",
    body: { allowed: Boolean(allowed) },
  });
}

export function setSetEditsAllowed(allowed) {
  return http("/ai/consent/set-edits", {
    method: "PUT",
    body: { allowed: Boolean(allowed) },
  });
}

/** Fixes assistants made to logged sets, newest first. */
export function getSetChanges() {
  return http("/ai/set-changes");
}

export function undoSetChange(id) {
  return http(`/ai/set-changes/${id}/undo`, { method: "POST" });
}

/** { count }: chats saved with the coach before it left the app. */
export function getOldChatCount() {
  return http("/coach/old-chats");
}

export function deleteOldChats() {
  return http("/coach/old-chats", { method: "DELETE" });
}

export function authorizeConnector(externalAuthId) {
  return http("/ai/connector/authorize", {
    method: "POST",
    body: { external_auth_id: externalAuthId },
  });
}

export function signOutConnector() {
  return http("/ai/connector/signout", { method: "POST" });
}
