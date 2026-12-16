def solve(low: int, high: int, k: int) -> int:
    count = 0
    for x in range(low, high + 1):
        if x % k != 0:
            continue
        even = odd = 0
        y = x
        while y > 0:
            if y % 2 == 0:
                even += 1
            else:
                odd += 1
            y //= 10
        if even == odd:
            count += 1
    return count
