def solve(n: int) -> int:
    odd = 0
    while n > 0:
        if n % 10 % 2 == 1:
            odd += 1
        n //= 10
    return odd
