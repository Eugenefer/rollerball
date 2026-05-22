extends WorldEnvironment

## Manages ProceduralSkyMaterial theme per difficulty and rotates the sky
## smoothly whenever the ball flips gravity, matching the SkyboxCanvas themes.

const ROTATION_SPEED := 4.0

const THEMES: Dictionary = {
	"classic-clouds": {
		"sky_top": Color(0.01, 0.52, 0.78),
		"sky_horizon": Color(0.73, 0.90, 0.99),
		"ground_horizon": Color(0.50, 0.70, 0.85),
		"ground_bottom": Color(0.06, 0.09, 0.15),
		"ambient": Color(0.70, 0.75, 0.85),
		"ambient_energy": 0.35,
	},
	"sunset-dream": {
		"sky_top": Color(0.44, 0.10, 0.46),
		"sky_horizon": Color(0.96, 0.25, 0.37),
		"ground_horizon": Color(0.70, 0.18, 0.27),
		"ground_bottom": Color(0.047, 0.039, 0.059),
		"ambient": Color(0.85, 0.50, 0.35),
		"ambient_energy": 0.25,
	},
	"deep-abyss": {
		"sky_top": Color(0.031, 0.20, 0.267),
		"sky_horizon": Color(0.082, 0.369, 0.459),
		"ground_horizon": Color(0.06, 0.33, 0.45),
		"ground_bottom": Color(0.047, 0.29, 0.431),
		"ambient": Color(0.20, 0.50, 0.65),
		"ambient_energy": 0.20,
	},
	"cosmic-space": {
		"sky_top": Color(0.06, 0.02, 0.11),
		"sky_horizon": Color(0.18, 0.06, 0.40),
		"ground_horizon": Color(0.10, 0.04, 0.25),
		"ground_bottom": Color(0.01, 0.0, 0.02),
		"ambient": Color(0.30, 0.10, 0.50),
		"ambient_energy": 0.15,
	},
	"inferno-lava": {
		"sky_top": Color(0.10, 0.02, 0.02),
		"sky_horizon": Color(0.50, 0.11, 0.11),
		"ground_horizon": Color(0.30, 0.07, 0.07),
		"ground_bottom": Color(0.0, 0.0, 0.0),
		"ambient": Color(0.80, 0.20, 0.10),
		"ambient_energy": 0.30,
	},
}

var _sky_mat: ProceduralSkyMaterial
var _ball: Node = null
var _last_up: Vector3i = Vector3i(0, 1, 0)
var _current_quat: Quaternion = Quaternion.IDENTITY
var _target_quat: Quaternion = Quaternion.IDENTITY


func _ready() -> void:
	if environment == null or environment.sky == null:
		return
	_sky_mat = environment.sky.sky_material as ProceduralSkyMaterial
	if _sky_mat == null:
		return
	_apply_theme(_theme_for_difficulty(GameState.current_difficulty))


func _process(delta: float) -> void:
	if _ball == null:
		_ball = get_tree().get_first_node_in_group("ball")
	if _ball == null:
		return

	var new_up: Vector3i = _ball.up_dir
	if new_up != _last_up:
		_last_up = new_up
		_target_quat = _up_to_quat(Vector3(new_up))

	_current_quat = _current_quat.slerp(_target_quat, ROTATION_SPEED * delta)
	environment.sky_rotation = _current_quat.get_euler()


func _apply_theme(theme_name: String) -> void:
	if _sky_mat == null or not THEMES.has(theme_name):
		return
	var t: Dictionary = THEMES[theme_name]
	_sky_mat.sky_top_color = t["sky_top"]
	_sky_mat.sky_horizon_color = t["sky_horizon"]
	_sky_mat.ground_horizon_color = t["ground_horizon"]
	_sky_mat.ground_bottom_color = t["ground_bottom"]
	environment.ambient_light_color = t["ambient"]
	environment.ambient_light_energy = float(t["ambient_energy"])


static func _theme_for_difficulty(d: int) -> String:
	match d:
		1: return "classic-clouds"
		2: return "sunset-dream"
		3: return "deep-abyss"
		4: return "cosmic-space"
		_: return "inferno-lava"


static func _up_to_quat(up: Vector3) -> Quaternion:
	if up.is_equal_approx(Vector3.UP):
		return Quaternion.IDENTITY
	if up.is_equal_approx(-Vector3.UP):
		# Anti-parallel: 180° around any perpendicular axis.
		return Quaternion(Vector3.RIGHT, PI)
	return Quaternion(Vector3.UP, up.normalized())
