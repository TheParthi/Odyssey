# Planted bug: a side with a prepared participant still aborts, as if it were only waiting.
"""sd-096 Three-phase commit under a partition: each side runs the termination rule alone and the sides can disagree."""

KNOWN = ("waiting", "prepared", "committed", "aborted")


def solve(input):
    sides = input["sides"]
    if len(sides) == 0:
        raise ValueError("At least one side is needed")
    decisions = []
    for i, side in enumerate(sides):
        if len(side) == 0:
            raise ValueError(f"Side {i} has no participants")
        for s in side:
            if s not in KNOWN:
                raise ValueError(f"Unknown state {s}")
        if "committed" in side and "aborted" in side:
            raise ValueError(f"Side {i} already holds both outcomes")
        if "committed" in side:
            decisions.append("commit")
        elif "aborted" in side:
            decisions.append("abort")
        else:
            decisions.append("abort")
    return {"decisions": decisions, "split": len(set(decisions)) > 1}
