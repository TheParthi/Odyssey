from typing import List


def solve(target: str, words: List[str], costs: List[int]) -> int:
    root = {}
    for w, word in enumerate(words):
        node = root
        for ch in word:
            node = node.setdefault(ch, {})
        if '$' not in node or costs[w] < node['$']:
            node['$'] = costs[w]
    n = len(target)
    dp = [-1] * (n + 1)
    dp[0] = 0
    for i in range(n):
        if dp[i] == -1:
            continue
        node = root
        for j in range(i, n):
            if target[j] not in node:
                break
            node = node[target[j]]
            if '$' in node and (dp[j + 1] == -1 or dp[i] + node['$'] < dp[j + 1]):
                dp[j + 1] = dp[i] + node['$']
    return dp[n]
