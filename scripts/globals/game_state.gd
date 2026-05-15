extends Node

signal gem_collected(total: int)
signal key_picked_up
signal level_completed
signal level_failed(reason: String)

var gems_collected: int = 0
var has_key: bool = false


func reset() -> void:
	gems_collected = 0
	has_key = false


func collect_gem() -> void:
	gems_collected += 1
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
