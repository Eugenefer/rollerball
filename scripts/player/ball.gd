class_name Ball
extends Node3D

## Tile-based ball with gravity-flip on edges.
##
## Controls: forward (W/↑) rolls one tile in cam_forward; turn_left/turn_right
## (A/← D/→) rotate cam_forward by ±90° around up_dir without moving; jump (Space)
## hops 2 tiles forward in a parabolic arc, landing on a single flat tile.
## State is fully described by (current_tile, up_dir, cam_forward).
## See CLAUDE.md → "Movimento" for the case analysis (flat / climb / outer wrap / fall).

const MOVE_DURATION := 0.22
const TURN_DURATION := 0.18
const JUMP_DURATION := 0.4
## Tile half-extent (0.5) + ball radius (0.35). Ball center sits on the face.
const BALL_OFFSET := 0.85
const BALL_RADIUS := 0.35
const JUMP_HEIGHT := 0.7
const CAMERA_HEIGHT := 2.0
const CAMERA_DISTANCE := 3.2

@onready var _camera_rig: Node3D = $CameraRig
@onready var _camera: Camera3D = $CameraRig/Camera3D
@onready var _mesh: MeshInstance3D = $Mesh

var current_tile: Vector3i = Vector3i.ZERO
var up_dir: Vector3i = Vector3i(0, 1, 0)
var cam_forward: Vector3i = Vector3i(0, 0, -1)

var _level: Node = null
var _moving: bool = false
var _dead: bool = false
var _mesh_quat: Quaternion = Quaternion.IDENTITY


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
	add_to_group("ball")
	_apply_skin()
	_snap()


func _apply_skin() -> void:
	# Settings autoload sceglie quale .tres applicare alla mesh della palla.
	# Se il file non esiste, lasciamo il materiale inline definito in ball.tscn.
	var skin_id: String = Settings.selected_skin
	var skin_path: String = "res://assets/skins/" + skin_id + ".tres"
	if not ResourceLoader.exists(skin_path):
		return
	var mat: Resource = load(skin_path)
	if mat is Material:
		_mesh.material_override = mat as Material


func _snap() -> void:
	global_position = Vector3(current_tile) + Vector3(up_dir) * BALL_OFFSET
	_camera_rig.transform.basis = _basis_from(up_dir, cam_forward)
	_camera.transform.origin = Vector3(0, CAMERA_HEIGHT, CAMERA_DISTANCE)
	_mesh_quat = Quaternion.IDENTITY
	_mesh.transform.basis = Basis(_mesh_quat)
	_update_camera_aim()


func _process(_delta: float) -> void:
	if not _moving and not _dead and _level != null:
		if Input.is_action_just_pressed("jump"):
			_try_jump()
		elif Input.is_action_just_pressed("turn_left"):
			_do_turn(1)
		elif Input.is_action_just_pressed("turn_right"):
			_do_turn(-1)
		elif Input.is_action_pressed("move_forward"):
			_try_move(cam_forward)
	if _level != null:
		_update_camera_aim()


func _update_camera_aim() -> void:
	# CameraRig is parented to Ball, so Camera3D's world position automatically tracks
	# ball.global_position + (CameraRig.basis * (0, CAMERA_HEIGHT, CAMERA_DISTANCE)).
	# We force the camera to look at the ball every frame so it can never drift.
	var up_vec: Vector3 = _camera_rig.transform.basis.y
	if up_vec.is_zero_approx():
		up_vec = Vector3(up_dir)
	_camera.look_at(global_position, up_vec)


func _try_move(d: Vector3i) -> void:
	var target := current_tile + d
	var target_top := target + up_dir
	var has_target: bool = _level.has_tile(target)
	var has_top: bool = _level.has_tile(target_top)

	if has_target and not has_top:
		_do_flat(target, d)
	elif has_target and has_top:
		_do_climb(d, target_top)
	else:
		_do_outer_wrap(d)


func _try_jump() -> void:
	var d: Vector3i = cam_forward
	var mid: Vector3i = current_tile + d
	var landing: Vector3i = current_tile + d * 2
	# Wall in trajectory: tile at mid+up blocks close (k=1), tile at landing+up far (k=2).
	# The ball travels forward fino a tangenza col muro, poi rimbalza indietro.
	if _level.has_tile(mid + up_dir):
		_do_bounce(d, 1)
		return
	if _level.has_tile(landing + up_dir):
		_do_bounce(d, 2)
		return
	if _level.has_tile(landing):
		_do_jump(landing, d)
		return
	# Pure void jump: no landing, no wall. Ball continues forward while falling
	# (forward motion only stops on collision; gravity does the rest).
	_do_jump_into_void(d)


func _do_flat(target: Vector3i, d: Vector3i) -> void:
	SfxPlayer.play_roll()
	_moving = true
	current_tile = target
	var target_pos := Vector3(target) + Vector3(up_dir) * BALL_OFFSET
	var roll_axis: Vector3 = Vector3(up_dir).cross(Vector3(d))
	var roll_angle: float = 1.0 / BALL_RADIUS
	var tw := create_tween().set_parallel(true)
	tw.tween_property(self, "global_position", target_pos, MOVE_DURATION) \
		.set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN_OUT)
	_add_roll(tw, roll_axis, roll_angle, MOVE_DURATION)
	tw.chain().tween_callback(_on_move_done)


func _do_climb(d: Vector3i, wall_tile: Vector3i) -> void:
	SfxPlayer.play_gravity_shift()
	# Pivots around the inner edge; ball bottom goes from -up to d.
	var new_up: Vector3i = -d
	var new_forward: Vector3i = up_dir
	var roll_axis: Vector3 = Vector3(d).cross(Vector3(up_dir))
	# Visual roll exaggerated to match flat moves so the player clearly sees the ball
	# rolling forward while gravity flips (geometrically it's only π/2; visually that's
	# too subtle compared to a flat move at ~164°).
	_do_flip(wall_tile, new_up, new_forward, roll_axis, 1.0 / BALL_RADIUS)


func _do_outer_wrap(d: Vector3i) -> void:
	SfxPlayer.play_gravity_shift()
	# Pivots around the outer edge of the current tile; bottom goes from -up to -d.
	var new_up: Vector3i = d
	var new_forward: Vector3i = -up_dir
	var roll_axis: Vector3 = Vector3(up_dir).cross(Vector3(d))
	# Una lerp lineare fra start (sopra la faccia +up) ed end (sopra la faccia +d)
	# taglierebbe l'angolo interno della tile: il centro palla passerebbe a ~0.6
	# dallo spigolo, raggio 0.35 → compenetrazione 0.05+. Spingiamo radialmente
	# fuori (lungo up + d) con un seno, così il centro resta tangente allo spigolo.
	var bulge: Vector3 = (Vector3(up_dir) + Vector3(d)).normalized()
	_do_flip(current_tile, new_up, new_forward, roll_axis, 1.0 / BALL_RADIUS, bulge)


func _do_flip(new_tile: Vector3i, new_up: Vector3i, new_forward: Vector3i, roll_axis: Vector3, roll_angle: float, bulge_dir: Vector3 = Vector3.ZERO) -> void:
	# Sanity: refuse to flip onto a face whose new "target_top" cell is solid.
	# That would mean we land embedded inside another tile.
	if _level.has_tile(new_tile + new_up):
		_do_fall()
		return
	_moving = true
	current_tile = new_tile
	up_dir = new_up
	cam_forward = new_forward
	var start_pos := global_position
	var target_pos := Vector3(new_tile) + Vector3(new_up) * BALL_OFFSET
	var target_basis := _basis_from(new_up, new_forward)
	var start_cam_quat := Quaternion(_camera_rig.transform.basis.orthonormalized())
	var target_cam_quat := Quaternion(target_basis)
	var has_bulge: bool = not bulge_dir.is_zero_approx()
	const BULGE_AMPLITUDE := 0.5
	var tw := create_tween().set_parallel(true)
	tw.tween_method(
		func(t: float) -> void:
			var p: Vector3 = start_pos.lerp(target_pos, t)
			if has_bulge:
				p += bulge_dir * BULGE_AMPLITUDE * sin(PI * t)
			global_position = p,
		0.0, 1.0, MOVE_DURATION
	)
	tw.tween_method(
		func(t: float) -> void:
			_camera_rig.transform.basis = Basis(start_cam_quat.slerp(target_cam_quat, t)),
		0.0, 1.0, MOVE_DURATION
	)
	_add_roll(tw, roll_axis, roll_angle, MOVE_DURATION)
	tw.chain().tween_callback(_on_move_done)


func _do_jump(landing: Vector3i, d: Vector3i) -> void:
	SfxPlayer.play_bounce()
	_moving = true
	var start_pos := global_position
	current_tile = landing
	var end_pos := Vector3(landing) + Vector3(up_dir) * BALL_OFFSET
	var up_vec := Vector3(up_dir)
	var roll_axis: Vector3 = Vector3(up_dir).cross(Vector3(d))
	var roll_angle: float = 2.0 / BALL_RADIUS
	var tw := create_tween().set_parallel(true)
	tw.tween_method(
		func(t: float) -> void:
			var p := start_pos.lerp(end_pos, t)
			p += up_vec * (JUMP_HEIGHT * 4.0 * t * (1.0 - t))
			global_position = p,
		0.0, 1.0, JUMP_DURATION
	)
	_add_roll(tw, roll_axis, roll_angle, JUMP_DURATION)
	tw.chain().tween_callback(_on_jump_done)


func _on_jump_done() -> void:
	_moving = false


func _do_bounce(d: Vector3i, wall_k: int) -> void:
	SfxPlayer.play_bounce()
	# Forward arc until tangent to the wall (face del muro a wall_k - 0.5 dal centro
	# tile, palla raggio 0.35 → centro palla a wall_k - 0.85 in avanti), poi recoil
	# fino al tile di partenza (mezza tile o più, a seconda della distanza del muro).
	_moving = true
	var start_pos := global_position
	var d_vec := Vector3(d)
	var up_vec := Vector3(up_dir)
	var fwd_dist: float = float(wall_k) - 0.85
	# Apex un po' alto per il muro lontano, più piatto per quello vicino.
	var apex_height: float = JUMP_HEIGHT * (0.4 if wall_k == 1 else 0.9)
	var apex_pos: Vector3 = start_pos + d_vec * fwd_dist + up_vec * apex_height
	var half: float = JUMP_DURATION * 0.5
	var roll_axis: Vector3 = Vector3(up_dir).cross(Vector3(d))
	var roll_angle: float = fwd_dist / BALL_RADIUS
	var tw := create_tween().set_parallel(true)
	tw.tween_property(self, "global_position", apex_pos, half) \
		.set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	_add_roll(tw, roll_axis, roll_angle, half)
	tw.chain()
	tw.set_parallel(true)
	tw.tween_property(self, "global_position", start_pos, half) \
		.set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	_add_roll(tw, roll_axis, -roll_angle, half)
	tw.chain().tween_callback(_on_move_done)


func _do_jump_into_void(d: Vector3i) -> void:
	# Physics-based trajectory: velocità in avanti costante, gravità verticale.
	# La palla continua ad avanzare durante la caduta finché non scende abbastanza
	# da uscire dalla scena, poi muore. Niente "stop" mid-air.
	_moving = true
	_dead = true
	var start_pos := global_position
	var d_vec := Vector3(d)
	var up_vec := Vector3(up_dir)
	# Parametri ricavati da JUMP_DURATION/JUMP_HEIGHT per coerenza visiva col salto normale:
	# forward speed = 2 tile / JUMP_DURATION, v0_up = 4*JUMP_HEIGHT/JUMP_DURATION (apex a JUMP_DURATION/2).
	var fwd_speed: float = 2.0 / JUMP_DURATION
	var v0_up: float = 4.0 * JUMP_HEIGHT / JUMP_DURATION
	var g: float = 2.0 * v0_up / JUMP_DURATION
	var fall_distance: float = 6.0
	# Risolve y(t) = -fall_distance per trovare quando smettere.
	var total_dur: float = (v0_up + sqrt(v0_up * v0_up + 2.0 * g * fall_distance)) / g
	var roll_axis: Vector3 = Vector3(up_dir).cross(Vector3(d))
	var roll_total: float = (fwd_speed * total_dur) / BALL_RADIUS
	var tw := create_tween().set_parallel(true)
	tw.tween_method(
		func(t: float) -> void:
			var time: float = t * total_dur
			var y_off: float = v0_up * time - 0.5 * g * time * time
			var d_off: float = fwd_speed * time
			global_position = start_pos + d_vec * d_off + up_vec * y_off,
		0.0, 1.0, total_dur
	)
	_add_roll(tw, roll_axis, roll_total, total_dur)
	tw.chain().tween_callback(func() -> void:
		SfxPlayer.play_death()
		GameState.player_died.emit("You fell")
	)


func _do_turn(direction: int) -> void:
	_moving = true
	var new_forward: Vector3i
	if direction > 0:
		new_forward = _vi_cross(up_dir, cam_forward)
	else:
		new_forward = _vi_cross(cam_forward, up_dir)
	cam_forward = new_forward
	var start_cam_quat := Quaternion(_camera_rig.transform.basis.orthonormalized())
	var target_cam_quat := Quaternion(_basis_from(up_dir, new_forward))
	var tw := create_tween()
	tw.tween_method(
		func(t: float) -> void:
			_camera_rig.transform.basis = Basis(start_cam_quat.slerp(target_cam_quat, t)),
		0.0, 1.0, TURN_DURATION
	)
	tw.tween_callback(_on_move_done)


func _do_fall() -> void:
	if _dead:
		return
	SfxPlayer.play_death()
	_dead = true
	var fall_pos := global_position + Vector3(-up_dir) * 6.0
	var tw := create_tween()
	tw.tween_property(self, "global_position", fall_pos, 0.6) \
		.set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	tw.tween_callback(func() -> void:
		GameState.player_died.emit("You fell")
	)


func _add_roll(tw: Tween, roll_axis: Vector3, roll_angle: float, duration: float) -> void:
	if roll_axis.is_zero_approx() or absf(roll_angle) < 0.0001:
		return
	var start_quat := _mesh_quat
	var delta_quat := Quaternion(roll_axis.normalized(), roll_angle)
	var end_quat := (delta_quat * start_quat).normalized()
	_mesh_quat = end_quat
	tw.tween_method(
		func(t: float) -> void:
			_mesh.transform.basis = Basis(start_quat.slerp(end_quat, t)),
		0.0, 1.0, duration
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
