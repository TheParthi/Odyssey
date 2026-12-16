def solve(s: str) -> int:
    starts = set()
    for c in s:
        starts.add(c)
    return len(starts)
