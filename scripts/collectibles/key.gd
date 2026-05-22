extends Area3D

@export var spin_speed: float = 1.4

func _ready() -> void:
	area_entered.connect(_on_area_entered)


func _process(delta: float) -> void:
	rotate_y(spin_speed * delta)


func _on_area_entered(_area: Area3D) -> void:
	SfxPlayer.play_collect_key()
	GameState.pick_up_key()
	queue_free()
