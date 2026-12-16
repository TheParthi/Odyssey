def solve(n: int) -> bool:
    text = str(n)
    k = len(text)
    total = 0
    for i in range(k):
        p = 1
        for _ in range(k):
            p = p * int(text[i])
        total = total + p
    return total == n
