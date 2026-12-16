def solve(primeOne: int, primeTwo: int) -> int:
    limit = primeOne * primeTwo
    can = [False] * (limit + 1)
    can[0] = True
    last = 0
    for x in range(1, limit + 1):
        can[x] = (x >= primeOne and can[x - primeOne]) or (x >= primeTwo and can[x - primeTwo])
        if not can[x]:
            last = x
    return last
