def solve(n: int) -> bool:
    if n == 1:
        return False
    prev, cur = 0, 1
    for _ in range(3, n + 1):
        prev, cur = cur, (prev + 1) ^ (cur + 1)
    return cur != 0
