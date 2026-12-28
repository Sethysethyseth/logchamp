import { http } from "./http.js";

export function searchExercises(q, { limit = 10 } = {}) {
  const params = new URLSearchParams({ q: String(q ?? "") });
  if (limit != null) {
    params.set("limit", String(limit));
  }
  return http(`/exercises/search?${params.toString()}`);
}

export function resolveExerciseNames(names) {
  return http("/exercises/resolve", { method: "POST", body: { names } });
}

export function getMuscles() {
  return http("/exercises/muscles");
}

export function createCustomExercise({ name, muscles, gear = null }) {
  return http("/exercises/custom", { method: "POST", body: { name, muscles, gear } });
}

export function listCustomExercises() {
  return http("/exercises/custom");
}

export function updateCustomExercise(id, patch) {
  return http(`/exercises/custom/${id}`, { method: "PATCH", body: patch });
}

export function deleteCustomExercise(id) {
  return http(`/exercises/custom/${id}`, { method: "DELETE" });
}

/** `similar`: a lift to copy muscles from. `existing`: the lift this name already is. */
export function getSimilarExercise(name, { excludeId = null } = {}) {
  const params = new URLSearchParams({ name });
  if (excludeId != null) params.set("excludeId", String(excludeId));
  return http(`/exercises/similar?${params.toString()}`);
}
