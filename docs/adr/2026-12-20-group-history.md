# Group history from saved draws

Accepted on 2026-12-20.

The Angular session list already loads the group's saved draws. Its history
view derives a giver-by-recipient table from that same list whenever it changes.
Pair direction and exact participant names identify each cell across sessions.
The animal and numeric identifiers belong to individual draws and can change.
Both axes include everyone across the saved draws. An unused pairing shows
“Never” when the two people participated together and “No shared draw”
when their participation never overlapped.

Cells show draw years newest first, using session names when several draws
share a calendar year. This keeps imported draws and changes to saved sessions
visible through the existing session API.
