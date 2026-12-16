# Planted bug: the middle key is copied into the right half as well as promoted (a B+tree leaf rule applied to a B-tree).
"""sd-046 B-tree leaf split: insert in order; on overflow promote the middle key and split around it."""
from bisect import bisect_left


def solve(input):
    keys, max_keys, insert = input["keys"], input["maxKeys"], input["insert"]
    if isinstance(max_keys, bool) or max_keys != int(max_keys) or max_keys < 2:
        raise ValueError("maxKeys must be a whole number ≥ 2")
    if len(keys) > max_keys:
        raise ValueError("The leaf already holds more keys than allowed")
    for i in range(1, len(keys)):
        if keys[i] <= keys[i - 1]:
            raise ValueError("keys must be sorted ascending without duplicates")
    if insert in keys:
        raise ValueError(f"{insert} is already in the leaf")
    lo = bisect_left(keys, insert)
    all_keys = keys[:lo] + [insert] + keys[lo:]
    if len(all_keys) <= max_keys:
        return {"split": False, "node": all_keys}
    mid = len(all_keys) // 2
    return {"split": True, "left": all_keys[:mid], "promoted": all_keys[mid], "right": all_keys[mid:]}
