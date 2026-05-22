extends Node

## Persistent player settings: audio bus volumes (linear 0..1) and selected skin id.
## Saved to user://settings.cfg so they survive across runs.

const SAVE_PATH := "user://settings.cfg"

signal volume_changed(bus_name: String, value: float)
signal skin_changed(skin_id: String)

const AVAILABLE_SKINS: Array[String] = ["checker", "solid", "beach_ball"]

var master_vol: float = 1.0
var music_vol: float = 0.8
var sfx_vol: float = 1.0
var selected_skin: String = "checker"


func _ready() -> void:
	_load()
	_apply_volume("Master", master_vol)
	_apply_volume("Music", music_vol)
	_apply_volume("SFX", sfx_vol)


func set_master(v: float) -> void:
	master_vol = clampf(v, 0.0, 1.0)
	_apply_volume("Master", master_vol)
	volume_changed.emit("master", master_vol)
	_save()


func set_music(v: float) -> void:
	music_vol = clampf(v, 0.0, 1.0)
	_apply_volume("Music", music_vol)
	volume_changed.emit("music", music_vol)
	_save()


func set_sfx(v: float) -> void:
	sfx_vol = clampf(v, 0.0, 1.0)
	_apply_volume("SFX", sfx_vol)
	volume_changed.emit("sfx", sfx_vol)
	_save()


func set_skin(id: String) -> void:
	if not AVAILABLE_SKINS.has(id):
		return
	selected_skin = id
	skin_changed.emit(id)
	_save()


func _apply_volume(bus_name: String, v: float) -> void:
	var idx: int = AudioServer.get_bus_index(bus_name)
	if idx < 0:
		return
	# Linear → dB; clamp near-zero so mute doesn't blow up to -inf.
	var db: float = linear_to_db(maxf(v, 0.0001))
	AudioServer.set_bus_volume_db(idx, db)
	AudioServer.set_bus_mute(idx, v <= 0.0001)


func _save() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("audio", "master", master_vol)
	cfg.set_value("audio", "music", music_vol)
	cfg.set_value("audio", "sfx", sfx_vol)
	cfg.set_value("appearance", "skin", selected_skin)
	cfg.save(SAVE_PATH)


func _load() -> void:
	var cfg := ConfigFile.new()
	if cfg.load(SAVE_PATH) != OK:
		return
	master_vol = float(cfg.get_value("audio", "master", master_vol))
	music_vol = float(cfg.get_value("audio", "music", music_vol))
	sfx_vol = float(cfg.get_value("audio", "sfx", sfx_vol))
	var s: String = String(cfg.get_value("appearance", "skin", selected_skin))
	if AVAILABLE_SKINS.has(s):
		selected_skin = s
