from typing import List


def solve(s: str, shift: List[List[int]]) -> str:
    t = s
    for direction, amount in shift:
        for _ in range(amount):
            if direction == 0:
                t = t[1:] + t[0]
            else:
                t = t[-1] + t[:-1]
    return t
