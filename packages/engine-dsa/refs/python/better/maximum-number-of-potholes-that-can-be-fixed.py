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
    runs.sort(reverse=True)
    left = budget
    fixed = 0
    for r in runs:
        if left <= 1:
            break
        if left >= r + 1:
            fixed += r
            left -= r + 1
        else:
            fixed += left - 1
            left = 0
    return fixed
