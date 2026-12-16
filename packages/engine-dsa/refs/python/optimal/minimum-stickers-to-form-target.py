from typing import List


def solve(stickers: List[str], target: str) -> int:
    t = len(target)
    full = (1 << t) - 1
    dp = [-1] * (full + 1)
    dp[0] = 0
    for mask in range(full):
        if dp[mask] == -1:
            continue
        for st in stickers:
            cur = mask
            for ch in st:
                for i in range(t):
                    if target[i] == ch and not (cur >> i) & 1:
                        cur |= 1 << i
                        break
            if dp[cur] == -1 or dp[mask] + 1 < dp[cur]:
                dp[cur] = dp[mask] + 1
    return dp[full]
