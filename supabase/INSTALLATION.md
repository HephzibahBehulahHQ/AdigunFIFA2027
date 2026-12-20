# Existing installation — do not replay

Root reviewed and installed the exact bytes of `migrations/20261220122000_adigunfifa2027_product_accounts.sql` on the existing HQ project `fqcbfnktdvqojyezxeis`.

- Provider migration: `20261220124911_adigunfifa2027_product_accounts`.
- SQL SHA256: `7a16ffeffeacd559974c16dddce098fcabf860a6ecb5749a12ab65900b06a0d9`.
- Production and preview each contain three RLS-protected tables, no direct anonymous/member table access, and authenticated-only session revoke.

The repository proposal filename and provider-assigned migration version differ. They describe the same verified SQL. Do not execute the proposal again, batch-push it, or repair shared migration history without central review. The SQL file remains immutable so its reviewed hash and the paired product normalisation proof remain verifiable.

No protected Worker secret/proof hash, public route or UI activation was provisioned by this installation. The existing game and publisher remain unchanged. Review `../development/account-rollout.md` for the remaining setup, native ownership, cloud/save and real two-owner acceptance gates. Private schemas must not be added to public PostgREST exposure.
