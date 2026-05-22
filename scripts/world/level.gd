class_name Level
extends Node3D

## Owns the spatial lookup of tiles and spawns the ball.

@export var start_tile: Vector3i = Vector3i(0, 0, 0)
@export var start_up: Vector3i = Vector3i(0, 1, 0)
@export var start_forward: Vector3i = Vector3i(0, 0, -1)
@export var ball_scene: PackedScene

var _tiles: Dictionary = {}
var _ball: Node = null


func _ready() -> void:
	_index_tiles()
	GameState.reset_level_state()
	_spawn_ball()


func _index_tiles() -> void:
	_tiles.clear()
	var tiles_root := get_node_or_null("Tiles")
	if tiles_root == null:
		push_warning("Level has no 'Tiles' child; nothing to index.")
		return
	for child in tiles_root.get_children():
		if child is Tile:
			_tiles[(child as Tile).tile_coord()] = child


func has_tile(coord: Vector3i) -> bool:
	return _tiles.has(coord)


func _spawn_ball() -> void:
	if ball_scene == null:
		push_error("Level.ball_scene is not set")
		return
	_ball = ball_scene.instantiate()
	add_child(_ball)
	if _ball.has_method("setup"):
		_ball.setup(self, start_tile, start_up, start_forward)


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("restart"):
		GameState.restart_level()
