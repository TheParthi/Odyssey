def solve(n: int) -> int:
    cnt = [0] * (n + 1)
    for p in range(2, n + 1):
        if cnt[p] == 0:
            for m in range(p, n + 1, p):
                cnt[m] += 1
    return sum(1 for k in range(1, n + 1) if cnt[k] == 2)
