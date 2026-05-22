class_name LevelGenerator
extends RefCounted

# Generates guaranteed-solvable single-path levels by simulating the same
# move case-analysis used at runtime in scripts/player/ball.gd, recording the
# tiles required for each move to resolve to the intended case (FLAT, CLIMB,
# OUTER_WRAP, JUMP) instead of falling or bouncing.

enum Move { FLAT, TURN_LEFT, TURN_RIGHT, CLIMB, OUTER_WRAP, JUMP }

const MAX_PATH_LENGTH := 40
const GEM_PROBABILITY := 0.25
const MOVE_RETRIES := 8
# An empty cell with this many or more cube-neighbors filled is a 1×1 pocket:
# nearly fully enclosed by geometry, hard to read and walk past. We reject moves
# that would create such a cell adjacent to any newly placed tile.
const POCKET_NEIGHBOR_THRESHOLD := 5
const AXIS_DIRS: Array[Vector3i] = [
	Vector3i(1, 0, 0), Vector3i(-1, 0, 0),
	Vector3i(0, 1, 0), Vector3i(0, -1, 0),
	Vector3i(0, 0, 1), Vector3i(0, 0, -1),
]


static func generate(difficulty: int, gen_seed: int = 0) -> Dictionary:
	var rng := RandomNumberGenerator.new()
	if gen_seed != 0:
		rng.seed = gen_seed
	else:
		rng.seed = Time.get_ticks_usec()

	var t: Vector3i = Vector3i.ZERO
	var u: Vector3i = Vector3i(0, 1, 0)
	var f: Vector3i = Vector3i(0, 0, -1)

	# Use a Dictionary as a set for O(1) lookups; ordered list keeps spawn order.
	var tile_set: Dictionary = {}
	var tile_list: Array[Vector3i] = []
	_add_tile(t, tile_set, tile_list)

	var requested: int = clampi(6 + difficulty * 2, 1, MAX_PATH_LENGTH)
	var weights := _weights_for(difficulty)

	var gems: Array[Vector3] = []
	# Track each state we land on (after each accepted move) so we can pick a
	# tile somewhere along the path for the key, before the goal.
	var path_states: Array = [{"tile": t, "up": u}]
	var last_move: int = -1
	var applied: int = 0
	var attempts_left: int = requested * MOVE_RETRIES

	while applied < requested and attempts_left > 0:
		var picked := false
		for retry in range(MOVE_RETRIES):
			attempts_left -= 1
			if attempts_left <= 0:
				break
			var move := _pick_move(weights, rng)

			# Disallow immediate left/right (or right/left) — visually a no-op.
			if (last_move == Move.TURN_LEFT and move == Move.TURN_RIGHT) \
					or (last_move == Move.TURN_RIGHT and move == Move.TURN_LEFT):
				continue

			var result := _try_apply(move, t, u, f, tile_set)
			if result.is_empty():
				continue

			# Reject placements that would carve out a 1×1 pocket — we want open
			# layouts with gaps at least 1×2 wide, never single isolated voids.
			if _move_creates_pocket(result["new_tiles"] as Array, tile_set):
				continue

			for nt in (result["new_tiles"] as Array):
				_add_tile(nt, tile_set, tile_list)

			t = result["new_tile"]
			u = result["new_up"]
			f = result["new_forward"]
			last_move = move
			applied += 1
			picked = true
			path_states.append({"tile": t, "up": u})

			if applied >= 2 and applied < requested \
					and rng.randf() < GEM_PROBABILITY:
				gems.append(Vector3(t) + Vector3(u) * 0.85)
			break

		if not picked:
			# Couldn't fit any move from this state — abandon the slot and move on.
			continue

	var goal_position: Vector3 = Vector3(t) + Vector3(u) * 0.85

	# Drop the key roughly two-thirds along the path so the player has to
	# traverse most of it before being able to finish.
	var key_position: Vector3 = goal_position
	if path_states.size() >= 3:
		var idx: int = clampi(int(round(path_states.size() * 0.66)), 1, path_states.size() - 2)
		var ks: Dictionary = path_states[idx]
		key_position = Vector3(ks["tile"]) + Vector3(ks["up"]) * 0.85

	# Strip any gem that coincides with the key (same tile + up_dir produces the
	# same world position): two collectibles must never share a tile face.
	var filtered_gems: Array[Vector3] = []
	for g in gems:
		if g == key_position or g == goal_position:
			continue
		filtered_gems.append(g)
	gems = filtered_gems

	return {
		"tiles": tile_list,
		"start_tile": Vector3i.ZERO,
		"start_up": Vector3i(0, 1, 0),
		"start_forward": Vector3i(0, 0, -1),
		"goal_tile": t,
		"goal_up": u,
		"goal_position": goal_position,
		"gem_positions": gems,
		"key_position": key_position,
		"path_length_actual": applied,
	}


static func _add_tile(tile: Vector3i, tile_set: Dictionary, tile_list: Array[Vector3i]) -> void:
	if tile_set.has(tile):
		return
	tile_set[tile] = true
	tile_list.append(tile)


static func _weights_for(difficulty: int) -> Array[float]:
	# Level 1 is essentially a flat path with rare turns; climbs/wraps/jumps
	# fade in gradually so early levels read as open spaces, not gnarly knots.
	var dt: float = clampf(float(difficulty - 1) / 9.0, 0.0, 1.0)
	var w: Array[float] = [
		lerpf(0.80, 0.35, dt), # FLAT
		lerpf(0.10, 0.13, dt), # TURN_LEFT
		lerpf(0.10, 0.13, dt), # TURN_RIGHT
		lerpf(0.00, 0.18, dt), # CLIMB
		lerpf(0.00, 0.14, dt), # OUTER_WRAP
		lerpf(0.00, 0.07, dt), # JUMP
	]
	return w


static func _move_creates_pocket(new_tiles: Array, tile_set: Dictionary) -> bool:
	# Simulate the placement on a shallow copy, then check every empty neighbor
	# of each newly placed tile. If any such cell has POCKET_NEIGHBOR_THRESHOLD+
	# tile neighbors, that cell is an undesirable 1×1 enclosed void.
	var after: Dictionary = tile_set.duplicate()
	for nt in new_tiles:
		after[nt] = true
	for nt in new_tiles:
		for d in AXIS_DIRS:
			var n: Vector3i = nt + d
			if after.has(n):
				continue
			var count: int = 0
			for d2 in AXIS_DIRS:
				if after.has(n + d2):
					count += 1
					if count >= POCKET_NEIGHBOR_THRESHOLD:
						return true
	return false


static func _pick_move(weights: Array[float], rng: RandomNumberGenerator) -> int:
	var total: float = 0.0
	for w in weights:
		total += w
	var r: float = rng.randf() * total
	var acc: float = 0.0
	for i in range(weights.size()):
		acc += weights[i]
		if r <= acc:
			return i
	return weights.size() - 1


static func _try_apply(move: int, t: Vector3i, u: Vector3i, f: Vector3i, tile_set: Dictionary) -> Dictionary:
	match move:
		Move.FLAT:
			var target := t + f
			# Reject if it would trigger CLIMB instead of FLAT.
			if tile_set.has(target + u):
				return {}
			return {
				"new_tile": target,
				"new_up": u,
				"new_forward": f,
				"new_tiles": [target] as Array,
			}
		Move.TURN_LEFT:
			var nf := _vi_cross(u, f)
			if nf == f or nf == Vector3i.ZERO:
				return {}
			return {
				"new_tile": t,
				"new_up": u,
				"new_forward": nf,
				"new_tiles": [] as Array,
			}
		Move.TURN_RIGHT:
			var nf := _vi_cross(f, u)
			if nf == f or nf == Vector3i.ZERO:
				return {}
			return {
				"new_tile": t,
				"new_up": u,
				"new_forward": nf,
				"new_tiles": [] as Array,
			}
		Move.CLIMB:
			# Would fall after the flip because the new "ceiling" exists.
			if tile_set.has(t + u):
				return {}
			var mid := t + f
			var top := t + f + u
			return {
				"new_tile": top,
				"new_up": -f,
				"new_forward": u,
				"new_tiles": [mid, top] as Array,
			}
		Move.OUTER_WRAP:
			# Need the forward tile to be empty so we wrap around the edge.
			if tile_set.has(t + f):
				return {}
			return {
				"new_tile": t,
				"new_up": f,
				"new_forward": -u,
				"new_tiles": [] as Array,
			}
		Move.JUMP:
			var mid := t + f
			var landing := t + f + f
			# Bounce conditions — anything overhead at mid or landing blocks us.
			if tile_set.has(mid + u) or tile_set.has(landing + u):
				return {}
			return {
				"new_tile": landing,
				"new_up": u,
				"new_forward": f,
				"new_tiles": [landing] as Array,
			}
	return {}


static func _vi_cross(a: Vector3i, b: Vector3i) -> Vector3i:
	var c := Vector3(a).cross(Vector3(b))
	return Vector3i(roundi(c.x), roundi(c.y), roundi(c.z))
