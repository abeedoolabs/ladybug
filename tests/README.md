# Generated conformance suite

```bash
npm test             # once
npm run test:watch   # on change
```

Needs a MongoDB. The suite redirects `MONGO_URL` to the same database name with `_test`
appended and drops it afterwards, so it never touches your development data — and it
refuses to run at all if it cannot tell the two apart.

**A missing database fails the run; it is never skipped.** A suite that reports green
having talked to no database has asserted nothing, and skips accumulate until that is all
you have.

## What is in here

| path | asks |
|---|---|
| `blueprint/permissions.test.ts` | Is every permission your roles blueprint grants one this app can hold, and one some generated code consults? |
| `access/<entity>.test.ts` | Does the generated service enforce `view:all` and `view:own` on this entity the way it claims to? |
| `harness/` | The database, the principals, the blueprint reader, the record factory. |

`blueprint/` tests **your blueprint** against the generated code. `access/` tests **the
generated code** — permissions are handed to the principal directly, so a failure there is
a defect in Radish, not in your blueprint.

## These files are generated

They are written through the regeneration contract: a file you have edited is kept and
named in the output on the next `radish create tests`, and one you have not touched picks
up improvements. `radish verify` lists what this app has customised.

Your own tests belong beside them — anything under `tests/` matching `*.test.ts` runs, and
the generator only ever writes the paths listed above.

## Adding to the factory

`harness/factory.ts` builds a minimal valid record from the generated field metadata. It
throws on a field type it does not recognise rather than guessing, because a guessed value
produces a record the contract rejects and a failure about the wrong thing. Add the type.
