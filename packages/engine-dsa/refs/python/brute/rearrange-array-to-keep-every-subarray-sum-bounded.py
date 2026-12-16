from typing import List


def solve(nums: List[int]) -> List[int]:
    lo = min(nums)
    hi = max(nums)
    a = sorted(nums)
    used = [False] * len(a)
    out = []

    def place(total, low, high):
        if high - low >= hi - lo:
            return False
        for k in range(len(a)):
            if used[k] or (k > 0 and a[k] == a[k - 1] and not used[k - 1]):
                continue
            used[k] = True
            out.append(a[k])
            s = total + a[k]
            if place(s, min(low, s), max(high, s)):
                return True
            out.pop()
            used[k] = False
        return len(out) == len(a)

    if place(0, 0, 0):
        return out
    return []
