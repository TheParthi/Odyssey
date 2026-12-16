from typing import List


def solve(lines: List[str]) -> str:
    screen = ''
    for i in range(len(lines)):
        screen = screen + lines[i]
        screen = screen + '\n'
    return screen
