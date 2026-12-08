# Workspace Toolchain Management

## Status

Idea

## Context

WSC is designed as a userspace-first workspace orchestrator.

Its primary responsibility is to manage development workspaces while remaining independent from system-wide package manager configurations.

The goal is to provide reproducible workspaces without modifying the user's existing environment.

---

## Core Principles

### Userspace First

WSC must never require root privileges for normal operation.

All commands should execute using the current user context.

Running WSC as root should be discouraged and require an explicit override.

Example:

```bash
wsc --allow-root ...
```

---

### Global WSC Configuration

WSC maintains its own global configuration directory.

Example:

```text
~/.config/wsc/
├── config.env
├── pnpm/
├── templates/
├── cache/
├── logs/
└── ...
```

This directory contains:

* WSC global configuration
* Package manager integration settings
* Shared templates
* Internal caches
* Logs

---

### Workspace Configuration

Each workspace remains self-contained.

Example:

```text
workspace/
└── .ws/
    ├── .env
    ├── projects.json
    ├── templates.json
    ├── watchers.json
    └── ...
```

This directory contains only workspace-specific data.

Examples:

* Project definitions
* Workspace templates
* Watchers configuration
* Logger configuration
* Workspace settings

---

## PNPM Integration

### Isolation From User Configuration

WSC must never overwrite or modify:

```text
~/.npmrc
~/.config/pnpm
```

The user's package manager configuration remains the user's responsibility.

---

### Dedicated WSC PNPM Configuration

All PNPM commands executed by WSC should use a dedicated configuration.

Example:

```text
~/.config/wsc/pnpm/
```

Possible execution model:

```bash
pnpm --config-dir ~/.config/wsc/pnpm ...
```

or equivalent mechanisms supported by PNPM.

The objective is to guarantee:

* Reproducibility
* Isolation
* No user configuration pollution

---

### Package Manager Abstraction

WSC should not directly depend on PNPM internals.

A dedicated package manager adapter layer should be introduced.

Example:

```text
PackageManagerAdapter
├── PnpmAdapter
├── YarnAdapter
├── NpmAdapter
└── ...
```

Benefits:

* Easier future support
* Cleaner command execution
* Toolchain abstraction

---

## Future Rust Integration

### Cargo Management

Cargo should follow the same philosophy.

Preferred long-term direction:

```text
~/.config/wsc/cargo/
```

or

```text
~/.local/share/wsc/cargo/
```

allowing WSC to manage a dedicated Cargo installation.

Benefits:

* Predictable toolchain versions
* Reproducible Rust workspaces
* Isolation from user Rust environments

---

### Toolchain Version Pinning

Long-term objective:

```text
Workspace
↓
Declared Toolchain
↓
Reproducible Environment
```

Examples:

* PNPM version
* Node version
* Cargo version
* Rust toolchain version

This concept should remain independent from the user's personal environment.

---

## WSC Versioning Strategy

WSC itself remains a globally installed userspace tool.

Workspaces do not embed their own WSC runtime.

Example:

```text
User
└── WSC v3.x

Workspace A
Workspace B
Workspace C
```

---

### Compatibility

Workspace configuration formats must be versioned.

Possible future strategy:

```text
Configuration format changes
=
Major version changes
```

When incompatibilities are detected:

* Migration may be proposed
* Rebuild may be required
* Workspace format validation should occur before execution

---

## Non Goals

WSC is not:

* A replacement for PNPM
* A replacement for Cargo
* A package manager
* A system administration tool

WSC orchestrates existing tools while remaining isolated from user and system configurations.

---

## Open Questions

* Exact location of Cargo-managed toolchains
* Version pinning strategy
* Workspace migration workflow
* Package manager adapter contracts
* Toolchain installation lifecycle
* Shared templates update mechanism
