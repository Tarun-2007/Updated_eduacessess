# Legacy data mapping status

The target entities do not yet provide a lossless mapping for the legacy schema:

- Auth users lack source status and timestamps.
- Exams lack availability windows, lifecycle flags, pass marks, negative marking, creator, timestamps, and decimal totals.
- Questions use four fixed options and do not retain source option IDs, labels, type, order, or decimal marks.
- Submissions do not retain attempt IDs, timing fields, submission type, or answer and option IDs.
- Evaluations lack source IDs, pass state, counts, details, evaluator, and audit history.

No migration utility is included and no legacy database has been read or changed. Map fields and IDs, validate credential-hash compatibility, rehearse against an isolated target, and reconcile records before any production migration.
