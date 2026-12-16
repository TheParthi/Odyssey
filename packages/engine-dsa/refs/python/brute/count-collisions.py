from typing import List


def solve(directions: str) -> int:
    total = 0
    n = len(directions)
    for i in range(n):
        d = directions[i]
        if d == 'R':
            for j in range(i + 1, n):
                if directions[j] != 'R':
                    total += 1
                    break
        elif d == 'L':
            for j in range(i - 1, -1, -1):
                if directions[j] != 'L':
                    total += 1
                    break
    return total
