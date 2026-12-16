def solve(text: str) -> str:
    screen = ''
    for i in range(len(text)):
        screen = screen + text[i]
    screen = screen + '\n'
    return screen
