def solve(start: int, goal: int) -> int:
    flips = 0
    while start > 0 or goal > 0:
        if start % 2 != goal % 2:
            flips += 1
        start //= 2
        goal //= 2
    return flips
