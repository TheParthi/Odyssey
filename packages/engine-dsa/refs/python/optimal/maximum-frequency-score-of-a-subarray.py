from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> int:
    MOD = 1000000007
    count = {}
    score = 0
    best = 0
    for i in range(len(nums)):
        if i >= k:
            y = nums[i - k]
            d = count[y]
            loss = y if d == 1 else pow(y, d, MOD) - pow(y, d - 1, MOD)
            score = (score - loss) % MOD
            if d == 1:
                del count[y]
            else:
                count[y] = d - 1
        x = nums[i]
        c = count.get(x, 0)
        gain = x if c == 0 else pow(x, c + 1, MOD) - pow(x, c, MOD)
        score = (score + gain) % MOD
        count[x] = c + 1
        if i >= k - 1 and score > best:
            best = score
    return best
