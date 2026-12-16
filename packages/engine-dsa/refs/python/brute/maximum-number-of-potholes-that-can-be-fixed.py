def solve(road: str, budget: int) -> int:
    runs = []
    ln = 0
    for ch in road:
        if ch == 'x':
            ln += 1
        elif ln > 0:
            runs.append(ln)
            ln = 0
    if ln > 0:
        runs.append(ln)

    def best(r: int, left: int) -> int:
        if r == len(runs):
            return 0
        top = best(r + 1, left)
        c = 1
        while c <= runs[r] and c + 1 <= left:
            top = max(top, c + best(r + 1, left - c - 1))
            c += 1
        return top

    return best(0, budget)
