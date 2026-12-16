from typing import List


def solve(s: str, queries: List[List[int]]) -> List[int]:
    pre = [[0] * 26]
    for ch in s:
        row = pre[-1][:]
        row[ord(ch) - 97] += 1
        pre.append(row)
    answer = []
    for l, r in queries:
        count = 0
        for c in range(26):
            k = pre[r + 1][c] - pre[l][c]
            count += k * (k + 1) // 2
        answer.append(count)
    return answer
