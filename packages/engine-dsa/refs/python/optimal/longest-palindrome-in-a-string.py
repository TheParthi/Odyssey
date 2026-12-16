def solve(s: str) -> int:
    unpaired = set()
    total = 0
    for ch in s:
        if ch in unpaired:
            unpaired.discard(ch)
            total += 2
        else:
            unpaired.add(ch)
    if unpaired:
        total += 1
    return total
