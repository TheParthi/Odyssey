def solve(N: int, M: int) -> int:
    for i in range(1, M + 1):
        p = i ** N
        if p == M:
            return i
        if p > M:
            break
    return -1
