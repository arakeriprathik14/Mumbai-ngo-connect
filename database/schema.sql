-- Mumbai NGO Connect: PostgreSQL schema
-- Run: cd server && npm run db:setup   (or: psql "$DATABASE_URL" -f database/schema.sql)

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,           -- bcrypt hash, never the password itself
  role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','ngo','admin')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id          SERIAL PRIMARY KEY,
  slug        TEXT UNIQUE NOT NULL,
  name        TEXT UNIQUE NOT NULL,
  description TEXT NOT NULL,
  accepts     TEXT[] NOT NULL DEFAULT '{}'   -- item types NGOs of this cause usually need
);

CREATE TABLE IF NOT EXISTS ngos (
  id          SERIAL PRIMARY KEY,
  name        TEXT UNIQUE NOT NULL,
  category_id INT NOT NULL REFERENCES categories(id),
  description TEXT NOT NULL,
  area        TEXT NOT NULL,            -- Mumbai locality, used for the map search
  address     TEXT,
  phone       TEXT,
  email       TEXT,
  website     TEXT,
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  owner_id    INT REFERENCES users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ngos_category_idx ON ngos(category_id);

CREATE TABLE IF NOT EXISTS follows (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ngo_id  INT NOT NULL REFERENCES ngos(id)  ON DELETE CASCADE,
  PRIMARY KEY (user_id, ngo_id)
);

CREATE TABLE IF NOT EXISTS events (
  id          SERIAL PRIMARY KEY,
  ngo_id      INT NOT NULL REFERENCES ngos(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  event_date  DATE NOT NULL,
  venue       TEXT,
  description TEXT,
  is_demo     BOOLEAN NOT NULL DEFAULT false,  -- sample events used to show the page
  photo_url   TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE events ADD COLUMN IF NOT EXISTS photo_url TEXT;  -- for databases created before event photos

-- An NGO asks for items (a "donation proposal")
CREATE TABLE IF NOT EXISTS donation_needs (
  id         SERIAL PRIMARY KEY,
  ngo_id     INT NOT NULL REFERENCES ngos(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  quantity   INT,
  status     TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- A person or NGO offers items to an NGO. Items only, never money.
CREATE TABLE IF NOT EXISTS donations (
  id         SERIAL PRIMARY KEY,
  donor_id   INT NOT NULL REFERENCES users(id),
  ngo_id     INT NOT NULL REFERENCES ngos(id),
  need_id    INT REFERENCES donation_needs(id),
  item_type  TEXT NOT NULL CHECK (item_type IN ('Clothes','Stationery','Books','Toys','Blankets','Pet supplies','Other')),
  quantity   INT NOT NULL CHECK (quantity > 0),
  handover   TEXT NOT NULL CHECK (handover IN ('drop_off','pickup')),
  note       TEXT,
  status     TEXT NOT NULL DEFAULT 'offered' CHECK (status IN ('offered','accepted','declined','collected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS messages (
  id           SERIAL PRIMARY KEY,
  ngo_id       INT NOT NULL REFERENCES ngos(id) ON DELETE CASCADE,
  from_user_id INT NOT NULL REFERENCES users(id),
  body         TEXT NOT NULL,
  email_status TEXT NOT NULL DEFAULT 'pending',  -- sent | skipped | failed | no_address
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Uploaded images are stored here so they survive redeploys on hosts that wipe local files
CREATE TABLE IF NOT EXISTS images (
  id         SERIAL PRIMARY KEY,
  mime       TEXT NOT NULL,
  data       BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Photos of an NGO (first one is the cover)
CREATE TABLE IF NOT EXISTS ngo_photos (
  id         SERIAL PRIMARY KEY,
  ngo_id     INT NOT NULL REFERENCES ngos(id) ON DELETE CASCADE,
  url        TEXT NOT NULL,
  caption    TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- The bridge: every time a member reaches out to an NGO (follow, message or donation)
CREATE TABLE IF NOT EXISTS connections (
  id         SERIAL PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ngo_id     INT NOT NULL REFERENCES ngos(id)  ON DELETE CASCADE,
  type       TEXT NOT NULL CHECK (type IN ('follow','message','donation')),
  ref_id     INT,                       -- id of the message or donation
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS connections_ngo_idx ON connections(ngo_id);
CREATE INDEX IF NOT EXISTS connections_user_idx ON connections(user_id);

-- Anonymous page views, to count visitors
CREATE TABLE IF NOT EXISTS site_visits (
  id         BIGSERIAL PRIMARY KEY,
  visitor_id TEXT NOT NULL,             -- random id kept in the visitor's browser
  path       TEXT NOT NULL,
  ngo_id     INT REFERENCES ngos(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS site_visits_time_idx ON site_visits(created_at);

INSERT INTO categories (slug, name, description, accepts) VALUES
 ('child-welfare','Child Welfare','Education, health and rights for children.','{Stationery,Books,Toys,Clothes}'),
 ('youth-volunteering','Youth & Volunteering','Youth programmes and ways to volunteer your time.','{Books,Stationery,Other}'),
 ('women-disability','Women & Disability','Support for women and for persons with disabilities.','{Clothes,Books,Stationery,Other}'),
 ('animal-care','Animal Care','Rescue, treatment and welfare of stray and abandoned animals.','{Blankets,"Pet supplies",Other}'),
 ('elderly-end-of-life','Elderly & End-of-Life Care','Care for the elderly and for people at the end of life.','{Clothes,Blankets,Books}'),
 ('food-relief','Food & Relief','Meals and relief for people in need.','{Other}'),
 ('community-welfare','Community Welfare','Health camps, local welfare and community development.','{Clothes,Stationery,Books,Blankets,Other}')
ON CONFLICT (slug) DO UPDATE SET accepts = EXCLUDED.accepts;
