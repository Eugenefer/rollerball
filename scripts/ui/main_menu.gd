extends Control

## Main menu entry point. Three views toggled via visibility: root buttons,
## options (audio sliders), skins (selectable list). Tutto su un solo scene.

const GAME_SCENE := "res://scenes/main.tscn"

@onready var _root_panel: Control = $MainPanel
@onready var _options_panel: Control = $OptionsPanel
@onready var _skins_panel: Control = $SkinsPanel

@onready var _master_slider: HSlider = $OptionsPanel/VBox/MasterRow/Slider
@onready var _music_slider: HSlider = $OptionsPanel/VBox/MusicRow/Slider
@onready var _sfx_slider: HSlider = $OptionsPanel/VBox/SFXRow/Slider
@onready var _master_value: Label = $OptionsPanel/VBox/MasterRow/Value
@onready var _music_value: Label = $OptionsPanel/VBox/MusicRow/Value
@onready var _sfx_value: Label = $OptionsPanel/VBox/SFXRow/Value

@onready var _skin_list: ItemList = $SkinsPanel/VBox/SkinList
@onready var _skin_status: Label = $SkinsPanel/VBox/Status


func _ready() -> void:
	$MainPanel/VBox/Play.pressed.connect(_on_play)
	$MainPanel/VBox/Options.pressed.connect(_show_options)
	$MainPanel/VBox/Skins.pressed.connect(_show_skins)
	$MainPanel/VBox/Quit.pressed.connect(_on_quit)

	$OptionsPanel/VBox/Back.pressed.connect(_show_root)
	$SkinsPanel/VBox/Back.pressed.connect(_show_root)

	_master_slider.value = Settings.master_vol
	_music_slider.value = Settings.music_vol
	_sfx_slider.value = Settings.sfx_vol
	_refresh_volume_labels()
	_master_slider.value_changed.connect(_on_master)
	_music_slider.value_changed.connect(_on_music)
	_sfx_slider.value_changed.connect(_on_sfx)

	_populate_skins()
	_skin_list.item_selected.connect(_on_skin_selected)

	_show_root()


func _show_root() -> void:
	_root_panel.visible = true
	_options_panel.visible = false
	_skins_panel.visible = false


func _show_options() -> void:
	_root_panel.visible = false
	_options_panel.visible = true
	_skins_panel.visible = false


func _show_skins() -> void:
	_root_panel.visible = false
	_options_panel.visible = false
	_skins_panel.visible = true


func _on_play() -> void:
	# Start a fresh run so gems/lives reset properly between menu sessions.
	GameState.new_game()
	get_tree().change_scene_to_file(GAME_SCENE)


func _on_quit() -> void:
	get_tree().quit()


func _on_master(v: float) -> void:
	Settings.set_master(v)
	_refresh_volume_labels()


func _on_music(v: float) -> void:
	Settings.set_music(v)
	_refresh_volume_labels()


func _on_sfx(v: float) -> void:
	Settings.set_sfx(v)
	_refresh_volume_labels()


func _refresh_volume_labels() -> void:
	_master_value.text = "%d%%" % roundi(_master_slider.value * 100.0)
	_music_value.text = "%d%%" % roundi(_music_slider.value * 100.0)
	_sfx_value.text = "%d%%" % roundi(_sfx_slider.value * 100.0)


func _populate_skins() -> void:
	_skin_list.clear()
	var labels := {
		"checker": "Default (Checker)",
		"solid": "Crimson",
		"beach_ball": "Beach Ball",
	}
	for id in Settings.AVAILABLE_SKINS:
		var label: String = labels.get(id, id)
		_skin_list.add_item(label)
		_skin_list.set_item_metadata(_skin_list.item_count - 1, id)
	# Preselect current.
	for i in range(_skin_list.item_count):
		if _skin_list.get_item_metadata(i) == Settings.selected_skin:
			_skin_list.select(i)
			break
	_update_skin_status()


func _on_skin_selected(idx: int) -> void:
	var id: String = String(_skin_list.get_item_metadata(idx))
	Settings.set_skin(id)
	_update_skin_status()


func _update_skin_status() -> void:
	_skin_status.text = "Active: " + Settings.selected_skin
