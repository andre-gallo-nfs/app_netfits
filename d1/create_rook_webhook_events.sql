-- ==============================================================================
-- NETFITS D1 MIGRATION: TABELA DE LOG & AUDITORIA DE WEBHOOKS ROOK CONNECT
-- Estritamente aditiva e não-destrutiva (LL-012 / GEMINI.md)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS rook_webhook_events (
  id TEXT PRIMARY KEY,
  receivedAt TEXT NOT NULL,
  rookUserId TEXT,
  resolvedUserId TEXT,
  clientUuid TEXT,
  dataStructure TEXT NOT NULL,
  pillar TEXT NOT NULL,
  dataSource TEXT,
  documentVersion TEXT,
  isTest INTEGER NOT NULL DEFAULT 0,
  hmacStatus TEXT NOT NULL DEFAULT 'missing',
  summaryJson TEXT,
  rawPayload TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rook_events_received ON rook_webhook_events(receivedAt DESC);
CREATE INDEX IF NOT EXISTS idx_rook_events_user ON rook_webhook_events(rookUserId, resolvedUserId);
CREATE INDEX IF NOT EXISTS idx_rook_events_pillar ON rook_webhook_events(pillar);
