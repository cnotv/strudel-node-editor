---
title: Connect a database
---

# Connect a database

The editor keeps everything in the browser's local storage. In Settings, under Database, you can
also connect a database of your own, so songs, instruments and settings follow you to another
browser. Local storage stays the source the editor reads; the database is a copy.

## Providers

- **IndexedDB (this browser).** No account and no network: a second copy kept in the browser's
  IndexedDB under the namespace you enter. It holds more than local storage allows and is a
  separate store, so it survives clearing local storage on its own. The editor still reads from
  local storage, so this is a mirror, not a replacement. Pick it to use only local stores.
- **Firebase Realtime Database.** Enter the database URL (`https://<name>.firebaseio.com`), a
  namespace and, if the rules need one, a database secret or ID token. Entries are written to
  `<namespace>/<key>.json`.
- **Supabase.** Enter the project URL (`https://<ref>.supabase.co`), a namespace and the anon
  key (or a user token). Create the table once in the SQL editor and let the key read and write
  it with a row level security policy of your own:

  ```sql
  create table strudel_entries (
    namespace text not null,
    key text not null,
    value text not null,
    primary key (namespace, key)
  );
  alter table strudel_entries enable row level security;
  ```

- **REST JSON endpoint.** Any server that answers `GET <url>/<namespace>` with an object of text
  values and accepts `PUT` and `DELETE` on `<url>/<namespace>/<key>`. The token is sent as a
  bearer header.

Cloudflare KV, PocketBase, Appwrite and similar can sit behind the REST endpoint today; a native
provider is one function in `createRemoteDatabaseClient.ts`.

The namespace is optional for every provider. It keeps several sets of data apart in one database,
and when left empty it is `strudel`.

## Move data between local storage and the database

Local storage always stays a store next to the database, so both hold your data. Two buttons
move it deliberately, each overwriting entries that share a key and leaving the rest:

- **Copy local to database** writes every saved entry of this browser to the database.
- **Copy database to local** writes every entry of the database to this browser. Reload the page
  afterwards, since the editor read its saved values when it started.

## Export and import

**Export saved data** downloads one JSON file with everything the editor saved, and **Import
saved data** reads such a file back, overwriting entries with the same key. This works with or
without a database, and an import is mirrored to a connected database. A file that is not a
saved data file is refused before anything is written. The OpenRouter key and the database
connection are left out of exports, and ignored in imports.

## Tests

The four providers are covered without a network: unit tests check each request's address,
method, headers and body, and an in-memory server that speaks each wire format checks a full
write, read, overwrite, delete, first merge and a copy each way. IndexedDB is tested with an in-memory implementation of the browser API. Nothing here has been
run against a live Firebase or Supabase project, so try your own once with a throwaway namespace.

## What is copied

On connect the two sides are merged and local values win, so connecting never overwrites your
work: entries only the database has are copied here (reload to use them) and entries only this
browser has are copied there. After that every write is mirrored. The OpenRouter key and the
connection itself are never copied. A failed write is dropped, so a database outage never blocks
the editor.

The access token is kept in local storage on this device, so use a token scoped to one namespace.
