from typing import List

B = 15


def solve(nums: List[int], low: int, high: int) -> int:
    ch = [[0, 0]]
    cnt = [0]

    def less(x, lim):
        n = 0
        res = 0
        for b in range(B, -1, -1):
            xb = (x >> b) & 1
            if (lim >> b) & 1:
                if ch[n][xb]:
                    res += cnt[ch[n][xb]]
                n = ch[n][xb ^ 1]
            else:
                n = ch[n][xb]
            if n == 0:
                break
        return res

    total = 0
    for x in nums:
        total += less(x, high + 1) - less(x, low)
        n = 0
        for b in range(B, -1, -1):
            bit = (x >> b) & 1
            if not ch[n][bit]:
                ch.append([0, 0]); cnt.append(0)
                ch[n][bit] = len(ch) - 1
            n = ch[n][bit]
            cnt[n] += 1
    return total
