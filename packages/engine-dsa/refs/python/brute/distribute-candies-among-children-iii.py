def solve(n: int, limit: int) -> int:
    count = 0
    for x in range(limit + 1):
        for y in range(limit + 1):
            for z in range(limit + 1):
                if x + y + z == n:
                    count += 1
    return count
