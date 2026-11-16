CREATE TABLE lesson_player_states (
  lesson_id TEXT PRIMARY KEY NOT NULL CHECK (length(trim(lesson_id)) BETWEEN 1 AND 120),
  state_json TEXT NOT NULL CHECK (json_valid(state_json)),
  updated_at TEXT NOT NULL
) STRICT;

CREATE TABLE lesson_player_checkpoints (
  id TEXT PRIMARY KEY NOT NULL,
  lesson_id TEXT NOT NULL REFERENCES lesson_player_states(lesson_id) ON DELETE RESTRICT,
  sequence INTEGER NOT NULL CHECK (sequence > 0),
  state_json TEXT NOT NULL CHECK (json_valid(state_json)),
  created_at TEXT NOT NULL,
  UNIQUE (lesson_id, sequence)
) STRICT;

CREATE INDEX idx_lesson_player_checkpoints_lesson
  ON lesson_player_checkpoints(lesson_id, sequence);

CREATE TRIGGER lesson_player_checkpoints_no_update
BEFORE UPDATE ON lesson_player_checkpoints
BEGIN
  SELECT RAISE(ABORT, 'Lesson player checkpoints are immutable.');
END;

CREATE TRIGGER lesson_player_checkpoints_no_delete
BEFORE DELETE ON lesson_player_checkpoints
BEGIN
  SELECT RAISE(ABORT, 'Lesson player checkpoints are immutable.');
END;

PRAGMA user_version = 2;
