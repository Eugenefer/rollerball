# Rollerball

Puzzle-platformer 3D in cui una sfera rotola lungo le facce di un mondo a cubi, sfidando la gravità ad ogni spigolo. Ispirato a classici ball-platformer della prima generazione 3D.

## Controlli

| Tasto | Azione |
|-------|--------|
| `W` / `↑` | Avanti |
| `S` / `↓` | Indietro |
| `A` / `←` | Sinistra |
| `D` / `→` | Destra |
| `R` | Reset livello |

Il movimento è **tile-per-tile**: ogni pressione muove la palla di una casella. Sugli spigoli la gravità si inverte automaticamente.

## Obiettivo (Livello 1)

1. Raccogli le **gemme** sparse lungo il percorso.
2. Trova la **chiave** in cima al muro.
3. Raggiungi il **goal** in fondo al livello — l'uscita si attiva solo con la chiave.

## Come eseguirlo

Richiede [Godot 4.6](https://godotengine.org/download) (Standard build, no .NET).

```
godot --path . scenes/main.tscn
```

Oppure: apri `project.godot` nell'editor Godot e premi **F5**.

## Stato del progetto

MVP — un singolo livello dimostrativo che esercita le tre meccaniche fondamentali (camminata su tile, climb di parete, wrap intorno a spigolo esterno). Asset: primitive Godot + materiali colorati. Nessun audio.

## Roadmap

- [ ] Più livelli + menu di selezione
- [ ] Timer e vite (per ora illimitati)
- [ ] Effetti particellari su gem pickup
- [ ] Audio royalty-free (freesound.org)
- [ ] Export build Windows
