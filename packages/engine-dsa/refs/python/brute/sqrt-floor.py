def solve(n: int) -> int:
    ans = 0
    i = 1
    while i <= n:
        if i * i <= n:
            ans = i
        else:
            break
        i += 1
    return ans
