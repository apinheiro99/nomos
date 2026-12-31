-- Up Migration
-- Which description template and version a project writes each type of card with. A project with no row follows the default (card_templates).
CREATE TABLE project_card_templates (
  project_id uuid NOT NULL REFERENCES projects ON DELETE CASCADE,
  item_type text NOT NULL CHECK (item_type IN ('epic', 'story', 'task', 'issue')),
  template_id text,
  version text,
  PRIMARY KEY (project_id, item_type),
  CHECK ((template_id IS NULL) = (version IS NULL))
);

-- Down Migration
DROP TABLE project_card_templates;
