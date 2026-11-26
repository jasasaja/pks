-- =============================================================================
-- Migration 003: Add is_featured column to berita
-- Marks berita as featured for spotlight / highlight on public pages
-- =============================================================================

ALTER TABLE berita ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_berita_is_featured ON berita USING btree (is_featured DESC);
