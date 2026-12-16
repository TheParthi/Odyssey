def solve(n: int) -> str:
    if n == 1:
        return '1'
    found = []
    pick = []

    def grow(rest: int, low: int) -> None:
        if rest == 1:
            found.append(''.join(pick))
            return
        for d in range(low, 10):
            if rest % d == 0:
                pick.append(str(d))
                grow(rest // d, d)
                pick.pop()

    grow(n, 2)
    if not found:
        return '-1'
    best = found[0]
    for s in found:
        if len(s) < len(best) or (len(s) == len(best) and s < best):
            best = s
    return best
