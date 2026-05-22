extends Node

## Procedural audio synthesis for all in-game sound effects.
## Pre-generates PCM buffers at startup; playing a sound is instant (push_buffer).
## All sounds routed through the SFX bus defined in default_bus_layout.tres.

const SAMPLE_RATE := 22050.0

var _bounce_buf: PackedVector2Array
var _roll_buf: PackedVector2Array
var _collect_gem_buf: PackedVector2Array
var _collect_key_buf: PackedVector2Array
var _gravity_buf: PackedVector2Array
var _complete_buf: PackedVector2Array
var _death_buf: PackedVector2Array


func _ready() -> void:
	_bounce_buf = _gen_bounce()
	_roll_buf = _gen_roll()
	_collect_gem_buf = _gen_collect_gem()
	_collect_key_buf = _gen_collect_key()
	_gravity_buf = _gen_gravity_shift()
	_complete_buf = _gen_level_complete()
	_death_buf = _gen_death()


func play_bounce() -> void:
	_play(_bounce_buf)

func play_roll() -> void:
	_play(_roll_buf)

func play_collect_gem() -> void:
	_play(_collect_gem_buf)

func play_collect_key() -> void:
	_play(_collect_key_buf)

func play_gravity_shift() -> void:
	_play(_gravity_buf)

func play_level_complete() -> void:
	_play(_complete_buf)

func play_death() -> void:
	_play(_death_buf)


func _play(buf: PackedVector2Array) -> void:
	if buf.is_empty():
		return
	var gen := AudioStreamGenerator.new()
	gen.mix_rate = SAMPLE_RATE
	gen.buffer_length = float(buf.size()) / SAMPLE_RATE + 0.15
	var player := AudioStreamPlayer.new()
	player.stream = gen
	player.bus = "SFX"
	add_child(player)
	player.play()
	var pb: AudioStreamGeneratorPlayback = player.get_stream_playback()
	if pb != null:
		pb.push_buffer(buf)
	player.finished.connect(player.queue_free)


# --- PCM generators ---

func _gen_bounce() -> PackedVector2Array:
	var root := 280.0
	var duration := 0.4
	var total := int(SAMPLE_RATE * duration)
	var buf := PackedVector2Array()
	buf.resize(total)
	var phase := 0.0
	for i in range(total):
		var t := float(i) / SAMPLE_RATE
		var hz := lerpf(root, root * 0.25, t / duration)
		var amp := exp(-6.0 * t) * 0.6
		phase += hz / SAMPLE_RATE
		var s := sin(phase * TAU) * amp
		buf[i] = Vector2(s, s)
	return buf


func _gen_roll() -> PackedVector2Array:
	# Short filtered noise burst matching MOVE_DURATION.
	var duration := 0.22
	var total := int(SAMPLE_RATE * duration)
	var buf := PackedVector2Array()
	buf.resize(total)
	for i in range(total):
		var t := float(i) / SAMPLE_RATE
		var amp := exp(-5.0 * t) * 0.12
		buf[i] = Vector2((randf() * 2.0 - 1.0) * amp, (randf() * 2.0 - 1.0) * amp)
	return buf


func _gen_collect_gem() -> PackedVector2Array:
	# Short bright ping at 660 Hz with fast decay.
	var root := 660.0
	var duration := 0.5
	var total := int(SAMPLE_RATE * duration)
	var buf := PackedVector2Array()
	buf.resize(total)
	var phase := 0.0
	for i in range(total):
		var t := float(i) / SAMPLE_RATE
		var amp := exp(-5.0 * t) * 0.4
		phase += root / SAMPLE_RATE
		var s := sin(phase * TAU) * amp
		buf[i] = Vector2(s, s)
	return buf


func _gen_collect_key() -> PackedVector2Array:
	# Triple bell chime arpeggio (C5, G5, C6) with 60 ms stagger.
	var root := 523.25
	var duration := 1.2
	var total := int(SAMPLE_RATE * duration)
	var buf := PackedVector2Array()
	buf.resize(total)
	var freqs := [root, root * 1.5, root * 2.0]
	var delay_sec := 0.06
	var ph0 := 0.0
	var ph1 := 0.0
	var ph2 := 0.0
	for i in range(total):
		var t := float(i) / SAMPLE_RATE
		var combined := 0.0
		if t >= 0.0:
			ph0 += freqs[0] / SAMPLE_RATE
			combined += sin(ph0 * TAU) * exp(-4.0 * t) * 0.25
		if t >= delay_sec:
			ph1 += freqs[1] / SAMPLE_RATE
			combined += sin(ph1 * TAU) * exp(-4.0 * (t - delay_sec)) * 0.25
		if t >= delay_sec * 2.0:
			ph2 += freqs[2] / SAMPLE_RATE
			combined += sin(ph2 * TAU) * exp(-4.0 * (t - delay_sec * 2.0)) * 0.25
		buf[i] = Vector2(combined, combined)
	return buf


func _gen_gravity_shift() -> PackedVector2Array:
	# Upward frequency sweep: sine + triangle mix for retro warp feel.
	var root := 220.0
	var duration := 0.6
	var total := int(SAMPLE_RATE * duration)
	var buf := PackedVector2Array()
	buf.resize(total)
	var phase := 0.0
	for i in range(total):
		var t := float(i) / SAMPLE_RATE
		var hz := root * pow(3.0, t / duration)
		var amp: float
		if t < 0.05:
			amp = (t / 0.05) * 0.4
		else:
			amp = exp(-5.0 * (t - 0.05)) * 0.4
		phase += hz / SAMPLE_RATE
		var sine_s: float = sin(phase * TAU) * amp
		var tri_s: float = (absf(fmod(phase + 0.25, 1.0) - 0.5) - 0.25) * 4.0 * amp
		var s: float = sine_s * 0.6 + tri_s * 0.4
		buf[i] = Vector2(s, s)
	return buf


func _gen_level_complete() -> PackedVector2Array:
	# Major arpeggio C4-E4-G4-C5 with 100 ms note stagger.
	var notes := [261.63, 329.63, 392.00, 523.25]
	var duration := 1.6
	var total := int(SAMPLE_RATE * duration)
	var buf := PackedVector2Array()
	buf.resize(total)
	var ph0 := 0.0
	var ph1 := 0.0
	var ph2 := 0.0
	var ph3 := 0.0
	for i in range(total):
		var t := float(i) / SAMPLE_RATE
		var combined := 0.0
		if t >= 0.0:
			ph0 += notes[0] / SAMPLE_RATE
			combined += sin(ph0 * TAU) * exp(-2.0 * t) * 0.25
		if t >= 0.1:
			ph1 += notes[1] / SAMPLE_RATE
			combined += sin(ph1 * TAU) * exp(-2.0 * (t - 0.1)) * 0.25
		if t >= 0.2:
			ph2 += notes[2] / SAMPLE_RATE
			combined += sin(ph2 * TAU) * exp(-2.0 * (t - 0.2)) * 0.25
		if t >= 0.3:
			ph3 += notes[3] / SAMPLE_RATE
			combined += sin(ph3 * TAU) * exp(-2.0 * (t - 0.3)) * 0.25
		buf[i] = Vector2(combined, combined)
	return buf


func _gen_death() -> PackedVector2Array:
	# Explosive noise crackle with fast amplitude decay.
	var duration := 0.7
	var total := int(SAMPLE_RATE * duration)
	var buf := PackedVector2Array()
	buf.resize(total)
	for i in range(total):
		var t := float(i) / SAMPLE_RATE
		var amp := exp(-3.0 * t) * 0.5
		buf[i] = Vector2((randf() * 2.0 - 1.0) * amp, (randf() * 2.0 - 1.0) * amp)
	return buf
