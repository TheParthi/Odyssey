def solve(n: int) -> int:
    composite = [False] * (n + 1)
    count = 0
    for i in range(2, n + 1):
        if composite[i]:
            continue
        count += 1
        for m in range(i * i, n + 1, i):
            composite[m] = True
    return count
