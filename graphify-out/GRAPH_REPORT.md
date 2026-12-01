# Graph Report - ECST Project  (2026-11-19)

## Corpus Check
- Corpus is ~10,290 words - fits in a single context window. You may not need a graph.

## Summary
- 77 nodes · 83 edges · 17 communities (6 shown, 11 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Store Core (get/save/points/progress)
- Documentation & Contracts
- Self-Contained App Views (auth/path/room/admin)
- Rooms Module (js/rooms.js)
- State & Storage Contracts
- Store Mutations (saveRoom/import/reset)
- App Router & UI (js/app.js)
- Store Load/Reset

## God Nodes (most connected - your core abstractions)
1. `save()` - 10 edges
2. `Self-Contained App (ECST_CCNA_Challenge_Labs.html)` - 7 edges
3. `draw()` - 5 edges
4. `load()` - 5 edges
5. `ECST CCNA Challenge Labs` - 4 edges
6. `Project Architecture` - 4 edges
7. `Hash-based Router (draw/hashchange)` - 4 edges
8. `header()` - 3 edges
9. `resetAll()` - 3 edges
10. `localStorage (ecst_v4)` - 3 edges

## Surprising Connections (you probably didn't know these)
- `localStorage State Schema` --details--> `localStorage (ecst_v4)`  [INFERRED]
  docs/CONTRACT.md → README.md
- `Script Loading Order` --equivalent_to--> `Self-Contained App (ECST_CCNA_Challenge_Labs.html)`  [INFERRED]
  index.html → ECST_CCNA_Challenge_Labs.html
- `Project Architecture` --references--> `Room & Question Schema`  [EXTRACTED]
  README.md → docs/CONTRACT.md
- `SEED Rooms Data (21 rooms)` --implements--> `SEED Data Format`  [EXTRACTED]
  ECST_CCNA_Challenge_Labs.html → docs/CONTRACT.md
- `Test Suite (tests.html)` --tests--> `ECST CCNA Challenge Labs`  [EXTRACTED]
  tests.html → README.md

## Import Cycles
- None detected.

## Communities (17 total, 11 thin omitted)

### Community 0 - "Store Core (get/save/points/progress)"
Cohesion: 0.17
Nodes (3): cleared(), D, unlocked()

### Community 1 - "Documentation & Contracts"
Cohesion: 0.17
Nodes (12): Cisco Command Normalization (Norm.ios), QuestionTypes Registry, Room & Question Schema, SEED Data Format, index.html (Entry Point), Script Loading Order, Project Architecture, Authentication (student/admin) (+4 more)

### Community 2 - "Self-Contained App Views (auth/path/room/admin)"
Cohesion: 0.43
Nodes (7): Admin Panel (CRUD rooms, view results), Auth Logic (login/reg/out), Leaderboard, Path View (rooms progress), Room View (questions + grading), Hash-based Router (draw/hashchange), Self-Contained App (ECST_CCNA_Challenge_Labs.html)

### Community 5 - "State & Storage Contracts"
Cohesion: 0.33
Nodes (6): Exam Contract, Store.saveRoom Logic, localStorage State Schema, Store API, localStorage (ecst_v4), Test Storage Key (ecst_test)

### Community 6 - "Store Mutations (saveRoom/import/reset)"
Cohesion: 0.33
Nodes (6): deleteRoom(), importBackup(), markSolved(), resetStudent(), save(), saveRoom()

### Community 7 - "App Router & UI (js/app.js)"
Cohesion: 0.70
Nodes (4): draw(), e(), header(), toast()

## Knowledge Gaps
- **8 isolated node(s):** `Authentication (student/admin)`, `Parts A-F Distribution`, `Store.saveRoom Logic`, `Exam Contract`, `Cisco Command Normalization (Norm.ios)` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 41 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `ECST CCNA Challenge Labs` connect `Documentation & Contracts` to `State & Storage Contracts`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._
- **What connects `Authentication (student/admin)`, `Parts A-F Distribution`, `Store.saveRoom Logic` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._