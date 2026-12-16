def solve(start: str, target: str) -> int:
    n = len(target)
    prev = list(range(n + 1))
    for i in range(1, len(start) + 1):
        cur = [i] + [0] * n
        for j in range(1, n + 1):
            if start[i - 1] == target[j - 1]:
                cur[j] = prev[j - 1]
            else:
                cur[j] = 1 + min(cur[j - 1], prev[j], prev[j - 1])
        prev = cur
    return prev[n]
