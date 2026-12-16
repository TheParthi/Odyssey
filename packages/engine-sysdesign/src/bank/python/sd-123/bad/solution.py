# Planted bug: a single file is reported as a rewritten group too.
"""sd-123 Compact small files: greedily pack consecutive files up to the target size; only groups of two or more are rewritten."""


def solve(input):
    sizes, target = input["sizes"], input["target"]
    if not target > 0 or any(s < 0 for s in sizes):
        raise ValueError("Target must be positive and sizes non-negative")
    groups = []
    files_after = 0
    rewritten = 0
    cur = []
    total = 0
    for i, s in enumerate(sizes + [None]):
        if s is None or (cur and total + s > target):
            if cur:
                files_after += 1
                if len(cur) >= 1:
                    groups.append(cur)
                    rewritten += total
            cur, total = [], 0
        if s is not None:
            cur.append(i)
            total += s
    return {"groups": groups, "filesAfter": files_after, "rewritten": rewritten}
