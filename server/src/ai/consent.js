// LOCAL descriptor for the AiConsent audit row only. Must never again be
// advertised in protected-resource metadata, sent in a WWW-Authenticate
// header, or required of an access token - the authorization server
// (WorkOS AuthKit) cannot issue this custom scope.
const CONNECTOR_SCOPE = "training:read";

function isConsentActive(row) {
  if (!row) return false;
  if (!row.grantedAt) return false;
  if (row.revokedAt != null) return false;
  return true;
}

function consentStateFor(row) {
  if (!isConsentActive(row)) {
    return { granted: false, grantedAt: null, scope: null };
  }
  const grantedAt =
    row.grantedAt instanceof Date
      ? row.grantedAt.toISOString()
      : new Date(row.grantedAt).toISOString();
  return {
    granted: true,
    grantedAt,
    scope: row.scope ?? null,
  };
}

function connectorAccess({ consentRow, aiConnectorEnabled }) {
  if (!isConsentActive(consentRow)) {
    return { allowed: false, reason: "no_consent" };
  }
  if (!aiConnectorEnabled) {
    return { allowed: false, reason: "not_entitled" };
  }
  return { allowed: true, reason: null };
}

/** Opt-in for connector drafts, blocks and workouts (BK11). Off unless timestamp is set. */
function blockDraftsAllowed(consent) {
  if (!isConsentActive(consent)) return false;
  return consent.blockDraftsAllowedAt != null;
}

/** Opt-in for seeing and fixing individual sets. Off unless timestamp is set. */
function setEditsAllowed(consent) {
  if (!isConsentActive(consent)) return false;
  return consent.setEditsAllowedAt != null;
}

/** Opt-in for reading plans and notes. Off unless timestamp is set. */
function plansAllowed(consent) {
  if (!isConsentActive(consent)) return false;
  return consent.plansAllowedAt != null;
}

module.exports = {
  CONNECTOR_SCOPE,
  isConsentActive,
  consentStateFor,
  connectorAccess,
  blockDraftsAllowed,
  setEditsAllowed,
  plansAllowed,
};
