
-- StitchCraft AI - Database Schema
-- PostgreSQL (Supabase)

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_name VARCHAR(100) NOT NULL,
    description TEXT,
    difficulty VARCHAR(30),
    status VARCHAR(30) DEFAULT 'planning',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS patterns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
    pattern_name VARCHAR(150) NOT NULL,
    description TEXT,
    pattern_json JSONB NOT NULL,
    validation_status VARCHAR(20) DEFAULT 'pending'
        CHECK (validation_status IN ('pending', 'valid', 'invalid')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (project_id, version)
);

CREATE TABLE IF NOT EXISTS pattern_rounds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pattern_id UUID NOT NULL REFERENCES patterns(id) ON DELETE CASCADE,
    round_number INTEGER NOT NULL CHECK (round_number > 0),
    instruction TEXT NOT NULL,
    stitch_count INTEGER NOT NULL CHECK (stitch_count >= 0),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (pattern_id, round_number)
);

CREATE TABLE IF NOT EXISTS yarn_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    yarn_name VARCHAR(100) NOT NULL,
    yarn_weight VARCHAR(50) NOT NULL,
    yards_per_skein NUMERIC(10,2) NOT NULL CHECK (yards_per_skein > 0),
    price_per_skein NUMERIC(10,2) NOT NULL CHECK (price_per_skein >= 0),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tutorials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(150) NOT NULL,
    description TEXT,
    difficulty VARCHAR(30) NOT NULL
        CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
    category VARCHAR(80),
    video_url TEXT,
    thumbnail_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saved_tutorials (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tutorial_id UUID NOT NULL REFERENCES tutorials(id) ON DELETE CASCADE,
    saved_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, tutorial_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_projects_user_id
    ON projects(user_id);

CREATE INDEX IF NOT EXISTS idx_patterns_project_id
    ON patterns(project_id);

CREATE INDEX IF NOT EXISTS idx_pattern_rounds_pattern_id
    ON pattern_rounds(pattern_id);

CREATE INDEX IF NOT EXISTS idx_tutorials_difficulty
    ON tutorials(difficulty);

CREATE INDEX IF NOT EXISTS idx_saved_tutorials_tutorial_id
    ON saved_tutorials(tutorial_id);
