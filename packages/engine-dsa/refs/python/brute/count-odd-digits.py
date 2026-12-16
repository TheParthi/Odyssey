def solve(n: int) -> int:
    odd = 0
    for ch in str(n):
        if ch.isdigit() and int(ch) % 2 == 1:
            odd += 1
    return odd
