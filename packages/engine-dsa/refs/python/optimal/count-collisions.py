def solve(directions: str) -> int:
    lo, hi = 0, len(directions) - 1
    while lo <= hi and directions[lo] == 'L':
        lo += 1
    while hi >= lo and directions[hi] == 'R':
        hi -= 1
    return sum(1 for i in range(lo, hi + 1) if directions[i] != 'S')
