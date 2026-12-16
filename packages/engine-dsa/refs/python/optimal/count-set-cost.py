def solve(n: int, k: int) -> int:
    x = n & 0xFFFFFFFF
    count = 0
    while x:
        x &= x - 1
        count += 1
    return count * k
