def solve(s: str, k: int) -> str:
    if k >= 2:
        return ''.join(sorted(s))
    best = s
    for i in range(1, len(s)):
        turned = s[i:] + s[:i]
        if turned < best:
            best = turned
    return best
