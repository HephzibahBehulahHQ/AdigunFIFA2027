# Rename metadata must describe the working revision

This separate follow-up stacks after guest PR56. It changes no account flags, SQL, managed configuration, service, proof, native engine/format or original publisher.

Previously a browser-row rename adopted new browser metadata into any open working copy with the same UUID, including a file, an older browser revision or an ambiguous legacy record. Cloud rename checked destination but skipped revision. That could make stale content appear current and permit a subsequent overwrite of newer stored work.

Rename metadata now applies only when the latest working value has the same explicit named destination, UUID and pre-rename row revision. Matching unsaved edits remain intact; a response cannot replace more recently edited content captured after the request began. File/cloud/browser contexts stay separate. Unknown legacy provenance cannot use a coincident revision to overwrite an existing browser row; an explicit separate copy remains available. No legacy bytes are deleted or silently adopted.

The native Chromium regression creates actual owner-scoped IndexedDB revisions, imports an actual native file where applicable, renames the newer row, and verifies that file/older/legacy metadata remains unchanged. A subsequent browser save must conflict while the newer stored content remains intact; an explicit copy succeeds with a separate UUID. All three scenarios reproduced the old defect before the fix and pass afterward. Existing matching-revision rename behavior remains covered. These are native UI/storage fixtures, not hosted privacy certification. Full required exact-head checks and preceding release verification remain necessary before source publication; all private capabilities stay off.
