from typing import Any, List, Optional

def solve(root: int, children: List[List[int]]) -> List[str]:
    logs = []
    stack = []
    deepest = 0
    if root != -1:
        stack.append([root, 0, 0])
    while stack:
        frame = stack[-1]
        if frame[2] == 0:
            logs.append(f'ENTER {frame[0]} {frame[1]}')
            deepest = max(deepest, len(stack))
        if frame[2] == 2:
            logs.append(f'EXIT {frame[0]} {frame[1]}')
            stack.pop()
        else:
            child = children[frame[0]][frame[2]]
            frame[2] += 1
            if child != -1:
                stack.append([child, frame[1] + 1, 0])
    logs.append(f'DEPTH {deepest}')
    return logs
