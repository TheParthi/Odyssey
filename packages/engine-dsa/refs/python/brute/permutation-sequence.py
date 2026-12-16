def solve(n: int, k: int) -> str:
    p = list(range(1, n + 1))
    for _ in range(1, k):
        i = n - 2
        while p[i] > p[i + 1]:
            i -= 1
        j = n - 1
        while p[j] < p[i]:
            j -= 1
        p[i], p[j] = p[j], p[i]
        p[i + 1:] = p[i + 1:][::-1]
    return ''.join(str(x) for x in p)
