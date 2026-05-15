extends Area3D

@export var spin_speed: float = 2.0

func _ready() -> void:
	area_entered.connect(_on_area_entered)


func _process(delta: float) -> void:
	rotate_y(spin_speed * delta)


func _on_area_entered(_area: Area3D) -> void:
	GameState.collect_gem()
	queue_free()
