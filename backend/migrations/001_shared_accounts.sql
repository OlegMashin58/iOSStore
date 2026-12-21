CREATE TABLE IF NOT EXISTS shared_accounts (
  id uuid PRIMARY KEY,
  name varchar(100) NOT NULL,
  credentials text NOT NULL,
  revision uuid NOT NULL
);
