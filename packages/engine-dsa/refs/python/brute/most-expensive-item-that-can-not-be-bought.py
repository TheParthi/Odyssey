def solve(primeOne: int, primeTwo: int) -> int:
    x = primeOne * primeTwo
    ok = True
    while ok:
        x -= 1
        ok = False
        for a in range(0, x + 1, primeOne):
            if (x - a) % primeTwo == 0:
                ok = True
    return x
