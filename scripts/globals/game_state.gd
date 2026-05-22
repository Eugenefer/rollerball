extends Node

signal gem_collected(total: int)
signal key_picked_up
signal level_completed
signal level_failed(reason: String)
signal player_died(reason: String)
signal lives_changed(lives: int)
signal extra_life_earned

const STARTING_LIVES := 3
const GEMS_FOR_EXTRA_LIFE := 100

var current_difficulty: int = 1
var lives: int = STARTING_LIVES
var gems_collected: int = 0
var has_key: bool = false


# Full reset for a brand-new run (game over → back to level 1).
func new_game() -> void:
	current_difficulty = 1
	lives = STARTING_LIVES
	gems_collected = 0
	has_key = false
	lives_changed.emit(lives)


# Per-level cleanup; preserves run-wide state (gems, lives, difficulty).
func reset_level_state() -> void:
	has_key = false


func collect_gem() -> void:
	gems_collected += 1
	if gems_collected >= GEMS_FOR_EXTRA_LIFE:
		gems_collected -= GEMS_FOR_EXTRA_LIFE
		lives += 1
		extra_life_earned.emit()
		lives_changed.emit(lives)
	gem_collected.emit(gems_collected)


func pick_up_key() -> void:
	if has_key:
		return
	has_key = true
	key_picked_up.emit()


func try_complete_level() -> bool:
	if not has_key:
		level_failed.emit("Find the key first")
		return false
	level_completed.emit()
	return true


func advance_level() -> void:
	current_difficulty += 1
	reset_level_state()
	call_deferred("_reload")


func restart_level() -> void:
	reset_level_state()
	call_deferred("_reload")


func lose_life() -> void:
	lives -= 1
	lives_changed.emit(lives)
	if lives <= 0:
		new_game()
	else:
		reset_level_state()
	call_deferred("_reload")


func _reload() -> void:
	var tree := Engine.get_main_loop() as SceneTree
	if tree != null:
		tree.reload_current_scene()
