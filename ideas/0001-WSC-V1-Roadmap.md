# WSC VNext Roadmap

## Goal

Build the first real consumer of Core Runtime.

The objective is not feature completeness.

The objective is to validate Core through real-world usage.

---

## Phase 0 - Cleanup

* [X] Archive old WSC implementation
* [X] Create clean workspace structure
* [X] Keep old code available for reference only

---

## Phase 1 - Workspace Bootstrap

### Init Command

* [ ] Create `wsc init`
* [ ] Create workspace root structure
* [ ] Create `.env`
* [ ] Create `wsc.json`

Expected Result:

```txt
workspace/
├── .env
├── wsc.json
└── .wsc/
```

---

## Phase 2 - Core Configuration

### core_config

Purpose:

Runtime and low-level configuration.

Storage:

```txt
.env
```

Examples:

* language
* runtime options
* environment overrides
* logging level
* working directory

Tasks:

* [ ] Create CoreConfig service
* [ ] Load `.env`
* [ ] Connect to Core stages
* [ ] Validate loading strategy

---

## Phase 3 - WSC Configuration

### config

Purpose:

Business-level configuration.

Storage:

```txt
wsc.json
```

Examples:

* projects
* templates
* tools
* watchers
* workspace settings

Tasks:

* [ ] Create Config service
* [ ] Load workspace JSON
* [ ] Save workspace JSON
* [ ] Validation layer

---

## Phase 4 - Logger

### Logger Service

Temporary Goal:

Provide direct logging and event logging.

Capabilities:

* [ ] info()
* [ ] warn()
* [ ] error()
* [ ] debug()

Sources:

* Direct API calls
* Core Events listeners

Output:

* stdout
* file logging (future)

Notes:

This service is temporary and will be simplified after static i18n integration in Core.

---

## Phase 5 - Console

### Console Service

Temporary Goal:

Provide rich terminal rendering.

Capabilities:

* [ ] print()
* [ ] sections
* [ ] tables
* [ ] colors

Sources:

* Direct rendering
* Event listeners

Notes:

Display logic may later move into Core once static i18n and display policies are available.

---

## Phase 6 - First Functional Init

Expected Result:

```bash
wsc init
```

Creates:

* workspace
* .env
* wsc.json

Displays:

* success messages
* errors
* warnings

---

## Phase 7 - Watchers V2

* [ ] Watch workspace files
* [ ] Watch configuration files
* [ ] Emit runtime events
* [ ] Logger integration

---

## Phase 8 - Tools V2

* [ ] Tool registration
* [ ] Tool execution
* [ ] Tool lifecycle
* [ ] Tool events

---

## Phase 9 - First Real Workspace

Validation Goals:

* [ ] Real project declaration
* [ ] Real watcher execution
* [ ] Real tool execution

Expected Result:

WSC becomes the first production consumer of Core Runtime.

---

## Deferred

* [ ] Static i18n integration
* [ ] Core display policies
* [ ] Advanced renderer migration
* [ ] Unit testing strategy
* [ ] Public NPM publication
