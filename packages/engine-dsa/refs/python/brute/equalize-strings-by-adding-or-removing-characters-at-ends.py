def solve(initial: str, target: str) -> int:
    m, n = len(initial), len(target)
    best = 0
    for i in range(m):
        for j in range(n):
            length = 0
            while i + length < m and j + length < n and initial[i + length] == target[j + length]:
                length += 1
            if length > best:
                best = length
    return m + n - 2 * best
