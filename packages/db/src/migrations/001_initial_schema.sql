CREATE TABLE schema_migrations (
  version INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  checksum TEXT NOT NULL,
  applied_at TEXT NOT NULL
) STRICT;

CREATE TABLE users (
  id TEXT PRIMARY KEY NOT NULL,
  display_name TEXT NOT NULL CHECK (length(trim(display_name)) BETWEEN 1 AND 120),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

CREATE TABLE courses (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 200),
  version TEXT NOT NULL CHECK (length(trim(version)) BETWEEN 1 AND 40),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

CREATE TABLE phases (
  id TEXT PRIMARY KEY NOT NULL,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 200),
  position INTEGER NOT NULL CHECK (position > 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (course_id, position)
) STRICT;

CREATE TABLE lessons (
  id TEXT PRIMARY KEY NOT NULL,
  phase_id TEXT NOT NULL REFERENCES phases(id) ON DELETE RESTRICT,
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 240),
  week INTEGER NOT NULL CHECK (week > 0),
  day INTEGER NOT NULL CHECK (day > 0),
  position INTEGER NOT NULL CHECK (position > 0),
  estimated_minutes INTEGER NOT NULL CHECK (estimated_minutes > 0),
  lesson_json TEXT NOT NULL CHECK (json_valid(lesson_json)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (phase_id, position),
  UNIQUE (phase_id, week, day)
) STRICT;

CREATE TABLE tool_sessions (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE RESTRICT,
  status TEXT NOT NULL CHECK (status IN ('active', 'completed')),
  state_json TEXT NOT NULL CHECK (json_valid(state_json)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (id, lesson_id, user_id)
) STRICT;

CREATE TABLE checkpoints (
  id TEXT PRIMARY KEY NOT NULL,
  tool_session_id TEXT NOT NULL REFERENCES tool_sessions(id) ON DELETE RESTRICT,
  sequence INTEGER NOT NULL CHECK (sequence > 0),
  label TEXT NOT NULL CHECK (length(trim(label)) BETWEEN 1 AND 200),
  content_json TEXT NOT NULL CHECK (json_valid(content_json)),
  created_at TEXT NOT NULL,
  UNIQUE (tool_session_id, sequence)
) STRICT;

CREATE TABLE submissions (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE RESTRICT,
  tool_session_id TEXT,
  content TEXT NOT NULL CHECK (length(content) > 0),
  created_at TEXT NOT NULL,
  FOREIGN KEY (tool_session_id, lesson_id, user_id)
    REFERENCES tool_sessions(id, lesson_id, user_id) ON DELETE RESTRICT
) STRICT;

CREATE TABLE scores (
  id TEXT PRIMARY KEY NOT NULL,
  submission_id TEXT NOT NULL UNIQUE REFERENCES submissions(id) ON DELETE RESTRICT,
  overall_score INTEGER NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
  verdict TEXT NOT NULL CHECK (verdict IN ('pass', 'revise')),
  score_json TEXT NOT NULL CHECK (json_valid(score_json)),
  created_at TEXT NOT NULL
) STRICT;

CREATE TABLE ai_messages (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  lesson_id TEXT NOT NULL REFERENCES lessons(id) ON DELETE RESTRICT,
  request_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  mode TEXT NOT NULL CHECK (
    mode IN ('coach', 'interviewee', 'interviewer', 'builder-under-test', 'critic')
  ),
  content TEXT NOT NULL CHECK (length(content) BETWEEN 1 AND 20000),
  created_at TEXT NOT NULL,
  UNIQUE (request_id, role)
) STRICT;

CREATE TABLE spec_packs (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
  version INTEGER NOT NULL CHECK (version > 0),
  content_json TEXT NOT NULL CHECK (json_valid(content_json)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (user_id, course_id)
) STRICT;

CREATE TABLE achievements (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  code TEXT NOT NULL CHECK (length(trim(code)) BETWEEN 1 AND 100),
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 200),
  metadata_json TEXT NOT NULL CHECK (json_valid(metadata_json)),
  earned_at TEXT NOT NULL,
  UNIQUE (user_id, code)
) STRICT;

CREATE INDEX idx_tool_sessions_user_lesson ON tool_sessions(user_id, lesson_id, updated_at);
CREATE INDEX idx_submissions_user_lesson ON submissions(user_id, lesson_id, created_at);
CREATE INDEX idx_ai_messages_lesson_time ON ai_messages(user_id, lesson_id, created_at);
CREATE INDEX idx_spec_packs_user ON spec_packs(user_id, updated_at);
CREATE INDEX idx_achievements_user ON achievements(user_id, earned_at);

PRAGMA user_version = 1;
