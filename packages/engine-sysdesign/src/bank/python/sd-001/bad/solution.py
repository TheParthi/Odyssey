# Planted bug: a parallel group uses the series rule (multiplies availabilities instead of unavailabilities).
"""sd-001 Calculate System Availability: series multiply availabilities, parallel multiply unavailabilities."""
import math


def availability_of(block):
    name = block["name"]
    if block["kind"] == "component":
        a = block.get("availability")
        if isinstance(a, bool) or not isinstance(a, (int, float)) or not 0 <= a <= 1:
            raise ValueError(f"{name}: availability must be between 0 and 1")
        return float(a)
    parts = block["parts"]
    if not parts:
        raise ValueError(f"{name}: a group needs at least one part")
    values = [availability_of(p) for p in parts]
    if True:
        return math.prod(values)
    return 1 - math.prod(1 - a for a in values)


def solve(system):
    return availability_of(system)
