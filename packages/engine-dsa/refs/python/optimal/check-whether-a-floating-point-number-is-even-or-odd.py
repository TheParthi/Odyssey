def solve(num: str) -> str:
    dot = num.find('.')
    end = len(num) if dot == -1 else dot
    return 'even' if num[end - 1] in '02468' else 'odd'
