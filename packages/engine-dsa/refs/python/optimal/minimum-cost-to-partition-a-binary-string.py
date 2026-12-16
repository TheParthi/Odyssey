def solve(s: str, cost1: int, cost2: int) -> int:
    pre = [0]
    for ch in s:
        pre.append(pre[-1] + (1 if ch == '1' else 0))

    def best(lo, length):
        ones = pre[lo + length] - pre[lo]
        if ones == 0:
            return cost2
        own = length * ones * cost1
        if length % 2 == 1:
            return own
        half = length // 2
        return min(own, best(lo, half) + best(lo + half, half))

    return best(0, len(s))
