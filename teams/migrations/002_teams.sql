CREATE TABLE board (name TEXT NOT NULL, revision INTEGER NOT NULL, expires INTEGER NOT NULL) STRICT;
CREATE TABLE accounts (
 id TEXT PRIMARY KEY REFERENCES employees(id),
 role TEXT NOT NULL CHECK(role IN ('owner','editor','viewer')),
 credential TEXT NOT NULL UNIQUE
) STRICT;
CREATE TABLE sessions (
 token TEXT PRIMARY KEY, person TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 expires INTEGER NOT NULL
) STRICT;
CREATE TABLE invitations (
 token TEXT PRIMARY KEY, role TEXT NOT NULL CHECK(role IN ('editor','viewer')), expires INTEGER NOT NULL
) STRICT;
CREATE TABLE events (
 seq INTEGER PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL, subject TEXT NOT NULL, recorded TEXT NOT NULL
) STRICT;
