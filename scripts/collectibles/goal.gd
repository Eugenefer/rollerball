extends Area3D

func _ready() -> void:
	area_entered.connect(_on_area_entered)


func _on_area_entered(_area: Area3D) -> void:
	if GameState.try_complete_level():
		SfxPlayer.play_level_complete()
