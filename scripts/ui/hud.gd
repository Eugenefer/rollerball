extends CanvasLayer

@onready var _gem_label: Label = $MarginContainer/VBox/GemLabel
@onready var _key_label: Label = $MarginContainer/VBox/KeyLabel
@onready var _message: Label = $MessageLabel
@onready var _message_timer: Timer = $MessageTimer


func _ready() -> void:
	GameState.gem_collected.connect(_on_gem)
	GameState.key_picked_up.connect(_on_key)
	GameState.level_completed.connect(_on_complete)
	GameState.level_failed.connect(_on_failed)
	_message_timer.timeout.connect(func() -> void: _message.text = "")
	_refresh()


func _refresh() -> void:
	_gem_label.text = "Gems: %d" % GameState.gems_collected
	_key_label.text = "Key: " + ("✓" if GameState.has_key else "—")


func _on_gem(_total: int) -> void:
	_refresh()


func _on_key() -> void:
	_refresh()
	_flash("Key acquired")


func _on_complete() -> void:
	_message.text = "Level Complete"


func _on_failed(reason: String) -> void:
	_flash(reason)


func _flash(text: String) -> void:
	_message.text = text
	_message_timer.start()
