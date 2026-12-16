def solve(d: int, low: int, high: int) -> int:
    count = 0
    for v in range(low, high + 1):
        x = v
        while x > 0:
            if x % 10 == d:
                count += 1
            x //= 10
    return count
