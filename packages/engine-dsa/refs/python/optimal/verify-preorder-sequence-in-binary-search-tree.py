from typing import List


def solve(preorder: List[int]) -> bool:
    stack = []
    low = float('-inf')
    for x in preorder:
        if x < low:
            return False
        while stack and stack[-1] < x:
            low = stack.pop()
        stack.append(x)
    return True
