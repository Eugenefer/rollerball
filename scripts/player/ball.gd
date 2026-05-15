class_name Ball
extends Node3D

## Tile-based ball with gravity-flip on edges.
##
## State is fully described by (current_tile, up_dir, cam_forward) where
## up_dir and cam_forward are unit axis Vector3i values, perpendicular to each other.
## See CLAUDE.md → "Movimento" for the case analysis (flat / climb / outer wrap / fall).

const MOVE_DURATION := 0.22
## Tile half-extent (0.5) + ball radius (0.35). Ball center sits on the face.
const BALL_OFFSET := 0.85

@onready var _camera_rig: Node3D = $CameraRig
@onready var _mesh: MeshInstance3D = $Mesh

var current_tile: Vector3i = Vector3i.ZERO
var up_dir: Vector3i = Vector3i(0, 1, 0)
var cam_forward: Vector3i = Vector3i(0, 0, -1)

var _level: Node = null
var _moving: bool = false
var _dead: bool = false


func setup(level: Node, start_tile_: Vector3i, start_up: Vector3i, start_forward: Vector3i) -> void:
	_level = level
	current_tile = start_tile_
	up_dir = start_up
	cam_forward = start_forward
	_moving = false
	_dead = false
	if is_inside_tree():
		_snap()


func _ready() -> void:
	_snap()


func _snap() -> void:
	global_position = Vector3(current_tile) + Vector3(up_dir) * BALL_OFFSET
	_camera_rig.transform.basis = _basis_from(up_dir, cam_forward)


func _process(_delta: float) -> void:
	if _moving or _dead or _level == null:
		return
	var dir := _read_input_dir()
	if dir != Vector3i.ZERO:
		_try_move(dir)


func _read_input_dir() -> Vector3i:
	var right := _vi_cross(up_dir, cam_forward)
	if Input.is_action_pressed("move_forward"):
		return cam_forward
	if Input.is_action_pressed("move_back"):
		return -cam_forward
	if Input.is_action_pressed("move_left"):
		return -right
	if Input.is_action_pressed("move_right"):
		return right
	return Vector3i.ZERO


func _try_move(d: Vector3i) -> void:
	var target := current_tile + d
	var target_top := target + up_dir
	var has_target: bool = _level.has_tile(target)
	var has_top: bool = _level.has_tile(target_top)

	if has_target and not has_top:
		_do_flat(target)
	elif has_target and has_top:
		_do_climb(d, target_top)
	else:
		_do_outer_wrap(d)


func _do_flat(target: Vector3i) -> void:
	_moving = true
	current_tile = target
	var target_pos := Vector3(target) + Vector3(up_dir) * BALL_OFFSET
	var tw := create_tween()
	tw.tween_property(self, "global_position", target_pos, MOVE_DURATION) \
		.set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN_OUT)
	tw.tween_callback(_on_move_done)


func _do_climb(d: Vector3i, wall_tile: Vector3i) -> void:
	var new_up: Vector3i = -d
	var new_forward: Vector3i = up_dir
	_do_flip(wall_tile, new_up, new_forward)


func _do_outer_wrap(d: Vector3i) -> void:
	var new_up: Vector3i = d
	var new_forward: Vector3i = -up_dir
	_do_flip(current_tile, new_up, new_forward)


func _do_flip(new_tile: Vector3i, new_up: Vector3i, new_forward: Vector3i) -> void:
	# Sanity: refuse to flip onto a face whose new "target_top" cell is solid.
	# That would mean we land embedded inside another tile.
	if _level.has_tile(new_tile + new_up):
		_do_fall()
		return
	_moving = true
	current_tile = new_tile
	up_dir = new_up
	cam_forward = new_forward
	var target_pos := Vector3(new_tile) + Vector3(new_up) * BALL_OFFSET
	var target_basis := _basis_from(new_up, new_forward)
	var start_quat := Quaternion(_camera_rig.transform.basis.orthonormalized())
	var target_quat := Quaternion(target_basis)
	var tw := create_tween().set_parallel(true)
	tw.tween_property(self, "global_position", target_pos, MOVE_DURATION) \
		.set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN_OUT)
	tw.tween_method(
		func(t: float) -> void:
			_camera_rig.transform.basis = Basis(start_quat.slerp(target_quat, t)),
		0.0, 1.0, MOVE_DURATION
	)
	tw.chain().tween_callback(_on_move_done)


func _do_fall() -> void:
	if _dead:
		return
	_dead = true
	var fall_pos := global_position + Vector3(-up_dir) * 6.0
	var tw := create_tween()
	tw.tween_property(self, "global_position", fall_pos, 0.6) \
		.set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	tw.tween_callback(func() -> void:
		GameState.level_failed.emit("You fell")
	)


func _on_move_done() -> void:
	_moving = false


static func _vi_cross(a: Vector3i, b: Vector3i) -> Vector3i:
	var c := Vector3(a).cross(Vector3(b))
	return Vector3i(roundi(c.x), roundi(c.y), roundi(c.z))


static func _basis_from(up: Vector3i, forward: Vector3i) -> Basis:
	# Godot convention: basis.z points backward (-forward).
	var z := -Vector3(forward).normalized()
	var y := Vector3(up).normalized()
	var x := y.cross(z).normalized()
	return Basis(x, y, z)
