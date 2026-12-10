# WSC — Workspace CLI

Workspace CLI built on [`@kamie-oss/core`](https://github.com/kamielabs/core).

---

## 🌍 Language

- 🇬🇧 English
- 🇫🇷 Français

---

## 🇬🇧 English

WSC manages development workspaces and their projects: workspace creation,
target detection (`.ws/` and `.pj/` markers, pnpm-like, no global registry),
strict configuration, and version control exclusions.

It is the first real consumer of Core: every runtime mechanism (parsing,
globals, events, outputs, i18n) comes from Core.

👉 Full docs: coming with v0.1.0
👉 Changes: [changelogs/wsc](./changelogs/wsc/)

---

## 🇫🇷 Français

WSC gère des workspaces de développement et leurs projets : création de
workspace, détection de la cible (marqueurs `.ws/` et `.pj/`, comme pnpm, sans
registre global), configuration stricte et exclusions du gestionnaire de
versions.

C'est le premier vrai consommateur du Core : tous les mécanismes du runtime
(parsing, globals, événements, sorties, i18n) viennent du Core.

👉 Documentation complète : à venir avec la v0.1.0
👉 Changements : [changelogs/wsc](./changelogs/wsc/)

---

## ⚙️ Status

v0.1 — rework in progress (on Core v0.1.0-rc.5)
