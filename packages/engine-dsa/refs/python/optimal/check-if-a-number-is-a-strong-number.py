def solve(n: int) -> str:
    table = [1]
    for m in range(1, 10):
        table.append(table[-1] * m)
    total, rest = 0, n
    while rest > 0:
        total += table[rest % 10]
        rest //= 10
    return 'Yes' if total == n else 'No'
