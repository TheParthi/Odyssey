from typing import Any, List, Optional

def solve(text: str) -> str:
    screen = ''

    def greet():
        nonlocal screen
        for ch in text:
            screen = screen + ch
        screen = screen + '\n'

    greet()
    return screen
