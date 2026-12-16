# Planted bug: range partitioning rounds the shard index instead of flooring it.
"""sd-066 Resharding moves: compare each key's shard before and after, under modulo or range partitioning."""
import math


def solve(input):
    frm, to = input["from"], input["to"]
    if any(isinstance(x, bool) or x != int(x) or x < 1 for x in (frm, to)):
        raise ValueError("Shard counts must be positive integers")
    space = input.get("space") or 0
    scheme = input["scheme"]
    if scheme == "range" and space < 1:
        raise ValueError("Range partitioning needs a key space")

    def shard_of(k, n):
        if scheme == "modulo":
            return math.fmod(k, n)  # JS % keeps the sign of the key
        if k < 0 or k >= space:
            raise ValueError(f"Key {k} is outside the key space")
        return math.floor((k * n) / space + 0.5)

    keys = input["keys"]
    moved = [k for k in keys if shard_of(k, frm) != shard_of(k, to)]
    return {"moved": len(moved), "fraction": len(moved) / len(keys) if keys else 0, "movedKeys": moved}
