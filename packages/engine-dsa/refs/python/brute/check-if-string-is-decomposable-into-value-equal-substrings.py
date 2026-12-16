def solve(s: str) -> bool:
    for p in range(0, len(s) - 1, 3):
        if s[p] != s[p + 1]:
            continue
        rest = s[:p] + s[p + 2:]
        if len(rest) % 3 != 0:
            continue
        ok = True
        for q in range(0, len(rest), 3):
            if rest[q] != rest[q + 1] or rest[q] != rest[q + 2]:
                ok = False
                break
        if ok:
            return True
    return False
