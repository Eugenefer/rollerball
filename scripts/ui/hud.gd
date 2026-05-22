extends CanvasLayer

const LIFE_FILLED := "●"
const LIFE_EMPTY := "○"
const ADVANCE_DELAY := 1.5
const DIE_DELAY := 1.2

@onready var _lives_label: Label = $MarginContainer/VBox/LivesLabel
@onready var _level_label: Label = $MarginContainer/VBox/LevelLabel
@onready var _gem_label: Label = $MarginContainer/VBox/GemLabel
@onready var _key_label: Label = $MarginContainer/VBox/KeyLabel
@onready var _message: Label = $MessageLabel
@onready var _message_timer: Timer = $MessageTimer

var _advancing: bool = false
var _dying: bool = false


func _ready() -> void:
	GameState.gem_collected.connect(_on_gem)
	GameState.key_picked_up.connect(_on_key)
	GameState.level_completed.connect(_on_complete)
	GameState.level_failed.connect(_on_failed)
	GameState.player_died.connect(_on_died)
	GameState.lives_changed.connect(_on_lives_changed)
	GameState.extra_life_earned.connect(_on_extra_life)
	_message_timer.timeout.connect(func() -> void: _message.text = "")
	_refresh()


func _refresh() -> void:
	_lives_label.text = _format_lives(GameState.lives)
	_level_label.text = "Level: %d" % GameState.current_difficulty
	_gem_label.text = "Gems: %d" % GameState.gems_collected
	_key_label.text = "Key: " + ("✓" if GameState.has_key else "—")


func _format_lives(n: int) -> String:
	# Render exactly 3 slots (filled or hollow) so the row never grows past start-of-run.
	var filled := clampi(n, 0, 3)
	return LIFE_FILLED.repeat(filled) + LIFE_EMPTY.repeat(maxi(0, 3 - filled))


func _on_gem(_total: int) -> void:
	_refresh()


func _on_key() -> void:
	_refresh()
	_flash("Key acquired")


func _on_lives_changed(_lives: int) -> void:
	_refresh()


func _on_extra_life() -> void:
	_flash("Extra life!")


func _on_complete() -> void:
	_message.text = "Level Complete"
	if _advancing:
		return
	_advancing = true
	get_tree().create_timer(ADVANCE_DELAY).timeout.connect(_do_advance)


func _do_advance() -> void:
	GameState.advance_level()


func _on_failed(reason: String) -> void:
	_flash(reason)


func _on_died(reason: String) -> void:
	if _dying:
		return
	_dying = true
	_flash(reason)
	get_tree().create_timer(DIE_DELAY).timeout.connect(_do_die)


func _do_die() -> void:
	GameState.lose_life()


func _flash(text: String) -> void:
	_message.text = text
	_message_timer.start()
