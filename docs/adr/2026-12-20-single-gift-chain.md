# One gift chain with a selected start

Accepted on 2026-12-20.

Shuffling receivers independently could create several disjoint loops. We
need everyone to take part in one sequence with a known first giver.

The form requires a participant as `start` when generating pairs. The server
tries remaining participants in random order and backtracks when a handoff
would repeat a previous pair, including the final return to the start.
The ten-person limit keeps this search bounded. If no cycle works, the API
returns HTTP 400. The ordered pairs preserve the start without a schema change.
Existing saved sessions retain their original order.
