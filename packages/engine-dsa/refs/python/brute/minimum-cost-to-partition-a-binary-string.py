def solve(s: str, cost1: int, cost2: int) -> int:
    def best(lo: int, length: int) -> int:
        ones = 0
        for i in range(lo, lo + length):
            if s[i] == '1':
                ones += 1
        own = cost2 if ones == 0 else length * ones * cost1
        if length % 2 == 1:
            return own
        half = length // 2
        split = best(lo, half) + best(lo + half, half)
        return min(own, split)

    return best(0, len(s))
