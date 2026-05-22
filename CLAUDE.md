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
| `scripts/globals/game_state.gd` | Autoload `GameState` — gem count, lives, has_key, `current_difficulty`, `advance_level()`, signals |
| `scripts/globals/settings.gd` | Autoload `Settings` — volumi (Master/Music/SFX) + skin selezionato, persistito in `user://settings.cfg` |
| `scripts/world/level_generator.gd` | `LevelGenerator.generate(difficulty, seed)` — generatore procedurale single-path |
| `scripts/world/generated_level.gd` | `GeneratedLevel extends Level` — istanzia tile/gem/key/goal dal generator in `_ready` prima del `super._ready()` |
| `assets/skins/` | Skin della palla come `.tres` (`checker.tres`, `solid.tres`). Caricati a runtime in `ball.gd::_apply_skin`. |
| `default_bus_layout.tres` | Audio bus layout: `Master`, `Music`, `SFX` — `Settings._apply_volume` setta `set_bus_volume_db` per nome. |

### Flusso scena

`scenes/ui/main_menu.tscn` è il main scene del progetto. "Play" → `GameState.new_game()` + `change_scene_to_file("res://scenes/main.tscn")`. `main.tscn` instance `generated_level.tscn` + `hud.tscn`. Il livello hand-authored `level_01.tscn` rimane in repo come reference ma non è più puntato dal main.

### Progressione di difficoltà

`GameState.current_difficulty: int` parte da 1. Al `level_completed`, l'HUD aspetta 1.5s poi chiama `GameState.advance_level()` che incrementa la difficoltà, resetta gli stati collezionabili e ricarica la scena corrente (deferito). Il `GeneratedLevel` rilegge `current_difficulty` all'`_ready` successivo.

### Convenzioni mondo (importanti per il gravity-flip)

- Un **Tile** è un cubo `1×1×1` posizionato a coordinate intere (`Vector3i`).
- Il **Level** mantiene `tiles: Dictionary[Vector3i, Node3D]` per lookup O(1).
- Lo stato della **Ball** è `(current_tile: Vector3i, up_dir: Vector3i, cam_forward: Vector3i)` dove `up_dir` e `cam_forward` sono versori assiali ±1 perpendicolari fra loro.

### Comandi

- **W / ↑** (`move_forward`, held) — rotola una tile in `cam_forward`. Trigger del case-analysis sotto.
- **A / ←** (`turn_left`, one-shot) — ruota `cam_forward` di +90° attorno a `up_dir` (`new_forward = up_dir × cam_forward`). La palla resta ferma, solo `CameraRig.basis` tween-a.
- **D / →** (`turn_right`, one-shot) — ruota di −90° (`new_forward = cam_forward × up_dir`).
- **Spazio** (`jump`, one-shot) — case analysis: muro davanti (`mid+up` o `landing+up`) → `_do_bounce` arc forward-and-back (palla raggiunge la tangenza col muro a `wall_k - 0.85` tile, poi torna al tile di partenza). Tile sotto a `landing` (`current_tile + 2d`) → `_do_jump` parabola standard. Nessun tile e nessun muro → `_do_jump_into_void` traiettoria fisica continua (velocità forward costante + gravità) finché la palla non scende abbastanza da uscire dalla scena, poi morte.
- **R** (`restart`) — `GameState.restart_level()`.

### Case analysis del movimento avanti (in `scripts/player/ball.gd`)

Con `d = cam_forward`:
1. **Flat move** — `level.has_tile(target)` e `not level.has_tile(target + up_dir)`: muovi sulla tile, orientation invariata.
2. **Climb (inner edge)** — `target` esiste E `target + up_dir` esiste: flip su parete. `new_up = -d`, `new_forward = up_dir`, `new_tile = target + up_dir`.
3. **Outer wrap (edge)** — `target` non esiste: wrap intorno allo spigolo della tile corrente. `new_up = d`, `new_forward = -up_dir`, `new_tile = current_tile`.
4. **Fall** — niente di tutto questo: game over (per ora reset livello).

Tutti i movimenti sono **tile-discreti** con tween di ~0.22s (turn 0.18, jump 0.4). La camera è in un `CameraRig: Node3D` figlio del ball: la sua `basis` viene tween-ata via `Quaternion.slerp` durante turn/flip.

### Rolling visivo

Il `Mesh` figlio della palla ha la sua basis aggiornata indipendentemente dalla camera, accumulata in `_mesh_quat`. Per ogni movimento:
- **Flat**: axis `up × d`, angle `1/BALL_RADIUS` (≈164°).
- **Climb**: axis `d × up`, angle `π/2` (il bottom della palla va da `-up` a `d`).
- **Outer wrap**: axis `up × d`, angle `π/2` (il bottom va da `-up` a `-d`). La traiettoria del centro **non** è una lerp lineare ma una lerp + offset radiale `(up + d).normalized() * 0.5 * sin(πt)`, altrimenti il centro palla taglia l'angolo della tile (raggio 0.35 contro distanza minima ~0.3 dallo spigolo).
- **Jump**: axis `up × d`, angle `2/BALL_RADIUS` (≈327°, quasi un giro completo).

### Menu / Skin / Audio

- `scenes/ui/main_menu.tscn` ha tre pannelli (`MainPanel`/`OptionsPanel`/`SkinsPanel`) toggled per visibilità da `main_menu.gd`.
- `Settings.AVAILABLE_SKINS` definisce gli id validi (oggi `["checker", "solid"]`); `ball.gd::_apply_skin` carica `res://assets/skins/{id}.tres` e lo applica come `material_override` della `Mesh`. Se il file non esiste, fallback al materiale inline definito in `ball.tscn`.
- I tre slider (Master/Music/SFX) chiamano `Settings.set_master/music/sfx`, che agisce su `AudioServer.set_bus_volume_db` per nome bus. La conversione è `linear_to_db(maxf(v, 0.0001))` con mute esplicito se `v ≤ 0.0001`.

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
