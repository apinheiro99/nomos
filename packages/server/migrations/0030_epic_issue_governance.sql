-- Up Migration
-- Epics and Issues are governed like Tasks and Stories: their moves are journaled and their handoffs notified.
ALTER TABLE transition_executions DROP CONSTRAINT transition_executions_item_type_check;
ALTER TABLE transition_executions ADD CONSTRAINT transition_executions_item_type_check CHECK (item_type IN ('task', 'story', 'epic', 'issue'));
ALTER TABLE notifications DROP CONSTRAINT notifications_item_kind_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_item_kind_check CHECK (item_kind IN ('task', 'story', 'epic', 'issue'));

-- Down Migration
-- Fails, and changes nothing, while a move or a notification of an Epic or Issue is stored: no row is deleted to go back.
ALTER TABLE transition_executions DROP CONSTRAINT transition_executions_item_type_check;
ALTER TABLE transition_executions ADD CONSTRAINT transition_executions_item_type_check CHECK (item_type IN ('task', 'story'));
ALTER TABLE notifications DROP CONSTRAINT notifications_item_kind_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_item_kind_check CHECK (item_kind IN ('task', 'story'));
