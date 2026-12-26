BEGIN;

CREATE TABLE public.user_profiles (
    user_id UUID PRIMARY KEY,

    headline TEXT NOT NULL DEFAULT '',
    bio TEXT NOT NULL DEFAULT '',
    location TEXT NOT NULL DEFAULT '',

    skills TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    education TEXT NOT NULL DEFAULT '',
    experience TEXT NOT NULL DEFAULT '',

    research_interests TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],

    github_url TEXT,
    linkedin_url TEXT,
    portfolio_url TEXT,

    avatar_url TEXT,
    cover_url TEXT,

    open_to_collaboration BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT user_profiles_user_id_fkey
        FOREIGN KEY (user_id)
        REFERENCES public.users(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);

COMMIT;
