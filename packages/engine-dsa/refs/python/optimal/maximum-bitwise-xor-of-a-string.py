def solve(s: str, t: str) -> str:
    ones = t.count('1')
    zeros = len(t) - ones
    out = []
    for c in s:
        if c == '1' and zeros > 0:
            zeros -= 1
            out.append('1')
        elif c == '0' and ones > 0:
            ones -= 1
            out.append('1')
        elif c == '1':
            ones -= 1
            out.append('0')
        else:
            zeros -= 1
            out.append('0')
    return ''.join(out)
