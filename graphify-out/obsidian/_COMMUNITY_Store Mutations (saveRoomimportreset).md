---
type: community
cohesion: 0.33
members: 6
---

# Store Mutations (saveRoom/import/reset)

**Cohesion:** 0.33 - loosely connected
**Members:** 6 nodes

## Members
- [[deleteRoom()]] - code - js/store.js
- [[importBackup()]] - code - js/store.js
- [[markSolved()]] - code - js/store.js
- [[resetStudent()]] - code - js/store.js
- [[save()]] - code - js/store.js
- [[saveRoom()]] - code - js/store.js

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Store_Mutations_saveRoom/import/reset
SORT file.name ASC
```

## Connections to other communities
- 6 edges to [[_COMMUNITY_Store Core (getsavepointsprogress)]]
- 2 edges to [[_COMMUNITY_Store LoadReset]]

## Top bridge nodes
- [[save()]] - degree 10, connects to 2 communities
- [[deleteRoom()]] - degree 2, connects to 1 community
- [[importBackup()]] - degree 2, connects to 1 community
- [[markSolved()]] - degree 2, connects to 1 community
- [[resetStudent()]] - degree 2, connects to 1 community