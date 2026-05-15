# Rollerball — guida per Claude

Progetto Godot 4.6 (Standard, no .NET). Path engine: `C:\Users\Anna\Downloads\Godot_v4.6.2-stable_win64.exe\Godot_v4.6.2-stable_win64.exe`.

## Cosa è

Puzzle-platformer 3D ispirato a classici ball-platformer anni '90: una sfera rotola sulle facce di un mondo a cubi e cambia gravità sui bordi.

> **Anti-copyright** — non scrivere mai il nome del gioco originale che ha ispirato questo (lo sai, inizia per K) in codice, asset, commit o documentazione user-facing. Tutti gli asset devono essere originali (primitive Godot + materiali colorati). Naming neutro: `gem`, `key`, `tile`, `goal`.

## Architettura

| Cartella | Contenuto |
|----------|-----------|
| `scenes/` | Tutte le scene `.tscn` (player, world, collectibles, ui) |
| `scripts/` | GDScript organizzato per dominio. Mirror della struttura di `scenes/` |
| `scripts/globals/game_state.gd` | Singleton autoload `GameState` — score, has_key, signals |

### Convenzioni mondo (importanti per il gravity-flip)

- Un **Tile** è un cubo `1×1×1` posizionato a coordinate intere (`Vector3i`).
- Il **Level** mantiene `tiles: Dictionary[Vector3i, Node3D]` per lookup O(1).
- Lo stato della **Ball** è `(current_tile: Vector3i, up_dir: Vector3i, cam_forward: Vector3i)` dove `up_dir` e `cam_forward` sono versori assiali ±1 perpendicolari fra loro.

### Movimento (in `scripts/player/ball.gd`)

Su input direzione `d`:
1. **Flat move** — `level.has_tile(target)` e `not level.has_tile(target + up_dir)`: muovi sulla tile, orientation invariata.
2. **Climb (inner edge)** — `target` esiste E `target + up_dir` esiste: flip su parete. `new_up = -d`, `new_forward = up_dir`, `new_tile = target + up_dir`.
3. **Outer wrap (edge)** — `target` non esiste: wrap intorno allo spigolo della tile corrente. `new_up = d`, `new_forward = -up_dir`, `new_tile = current_tile`.
4. **Fall** — niente di tutto questo: game over (per ora reset livello).

Tutti i movimenti sono **tile-discreti** con tween di ~0.22s. La camera è in un `CameraRig: Node3D` figlio del ball: la sua `basis` viene tween-ata via `Quaternion.slerp` durante i flip.

## Convenzioni codice

- File: `snake_case.gd`, scene: `snake_case.tscn`
- Nodi: `PascalCase`
- Variabili private: `_underscore_prefix`
- Costanti: `SCREAMING_SNAKE_CASE`
- Signal: passato semplice, `gem_collected`, `level_completed`
- Usa `class_name` solo per script riusati da più scene

## Layer fisica

| ID | Nome |
|----|------|
| 1 | World |
| 2 | Player |
| 3 | Killzone |
| 4 | Collectible |

Ball ha un `Area3D` "Trigger" su layer 2. Gem/Key/Goal sono `Area3D` su layer 4, mask 2.

## Come avviare

- **Editor**: aprire `project.godot` in Godot 4.6, F5 (run main scene)
- **Headless / CLI** (per smoke test):
  ```
  & "C:\Users\Anna\Downloads\Godot_v4.6.2-stable_win64.exe\Godot_v4.6.2-stable_win64.exe" --path . scenes/main.tscn
  ```
- **Import-only (verifica errori di parsing senza UI)**:
  ```
  & "C:\Users\Anna\Downloads\Godot_v4.6.2-stable_win64.exe\Godot_v4.6.2-stable_win64.exe" --headless --path . --quit-after 50
  ```

## MCP Godot

Configurato in `.mcp.json` (project-scope), server `@coding-solo/godot-mcp`. I tool MCP si caricano al riavvio della sessione Claude Code. Dopo il riavvio si può usare `mcp__godot__*` per lanciare scene, leggere errori, creare nodi.

## Aggiornare questo file

Se aggiungi cartelle/sottosistemi nuovi, riporta qui le decisioni importanti. Non duplicare il codice — solo le invarianti che non si vedono dal codice.
