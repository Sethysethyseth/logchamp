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

export function setPlansAllowed(allowed) {
  return http("/ai/consent/plans", {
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

export function authorizeConnector(externalAuthId) {
  return http("/ai/connector/authorize", {
    method: "POST",
    body: { external_auth_id: externalAuthId },
  });
}

export function signOutConnector() {
  return http("/ai/connector/signout", { method: "POST" });
}
