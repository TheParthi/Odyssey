from typing import List


def solve(heights: List[int]) -> int:
    n = len(heights)
    kids = [[] for _ in range(n)]
    stack = []
    for i in range(n):
        while stack and heights[stack[-1]] < heights[i]:
            kids[i].append(stack.pop())
        stack.append(i)
    stack = []
    for i in range(n - 1, -1, -1):
        while stack and heights[stack[-1]] < heights[i]:
            kids[i].append(stack.pop())
        stack.append(i)
    dp = [0] * n
    answer = 0
    for root in range(n):
        if dp[root] == 0:
            work = [(root, 0)]
            while work:
                i, idx = work.pop()
                if idx < len(kids[i]):
                    work.append((i, idx + 1))
                    j = kids[i][idx]
                    if dp[j] == 0:
                        work.append((j, 0))
                else:
                    best = 0
                    for j in kids[i]:
                        if dp[j] > best:
                            best = dp[j]
                    dp[i] = best + 1
        answer = max(answer, dp[root])
    return answer
