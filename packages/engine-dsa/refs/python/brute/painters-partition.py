from typing import List


def solve(boards: List[int], painters: int, time: int) -> int:
    cap = max(boards)
    while True:
        used, load = 1, 0
        for b in boards:
            if load + b > cap:
                used += 1
                load = b
            else:
                load += b
        if used <= painters:
            return (cap * time) % 10000003
        cap += 1
