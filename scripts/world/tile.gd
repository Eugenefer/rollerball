class_name Tile
extends Node3D

## A 1×1×1 navigable block. Coordinates are derived from position rounded to int.

func tile_coord() -> Vector3i:
	return Vector3i(roundi(position.x), roundi(position.y), roundi(position.z))
