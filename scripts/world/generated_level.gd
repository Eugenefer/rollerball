class_name GeneratedLevel
extends Level

## Builds tiles, gems, and goal at runtime from LevelGenerator output,
## then defers to Level._ready() for indexing and ball spawn.

const LevelGeneratorScript = preload("res://scripts/world/level_generator.gd")

@export var tile_scene: PackedScene
@export var gem_scene: PackedScene
@export var key_scene: PackedScene
@export var goal_scene: PackedScene
@export var fixed_seed: int = 0


func _ready() -> void:
	var difficulty: int = 1
	if "current_difficulty" in GameState:
		difficulty = GameState.current_difficulty

	var result: Dictionary = LevelGeneratorScript.generate(difficulty, fixed_seed)

	var tiles_root := $Tiles
	for t in result.tiles:
		var tile_inst := tile_scene.instantiate()
		tile_inst.position = Vector3(t)
		tiles_root.add_child(tile_inst)

	var collectibles_root := $Collectibles
	for pos in result.gem_positions:
		var gem_inst := gem_scene.instantiate()
		gem_inst.position = pos
		collectibles_root.add_child(gem_inst)

	if key_scene != null and result.has("key_position"):
		var key_inst := key_scene.instantiate()
		key_inst.position = result.key_position
		collectibles_root.add_child(key_inst)

	var goal_inst := goal_scene.instantiate()
	goal_inst.position = result.goal_position
	collectibles_root.add_child(goal_inst)

	start_tile = result.start_tile
	start_up = result.start_up
	start_forward = result.start_forward

	super._ready()
