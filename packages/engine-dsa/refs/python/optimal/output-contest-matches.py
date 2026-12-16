def solve(n: int) -> str:
    teams = [str(t) for t in range(1, n + 1)]
    size = n
    while size > 1:
        for i in range(size // 2):
            teams[i] = '(' + teams[i] + ',' + teams[size - 1 - i] + ')'
        size //= 2
    return teams[0]
