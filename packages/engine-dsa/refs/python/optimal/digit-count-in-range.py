def solve(d: int, low: int, high: int) -> int:
    def up_to(x):
        total = 0
        p = 1
        while p <= x:
            left = x // (p * 10)
            cur = (x // p) % 10
            right = x % p
            if d > 0:
                total += left * p
            elif left > 0:
                total += (left - 1) * p
            if not (d == 0 and left == 0):
                if cur > d:
                    total += p
                elif cur == d:
                    total += right + 1
            p *= 10
        return total
    return up_to(high) - up_to(low - 1)
