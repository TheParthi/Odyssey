def solve(s: str) -> str:
    words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
    out = []
    i = 0
    while i < len(s):
        found = -1
        for d in range(10):
            if s.startswith(words[d], i):
                found = d
        if found >= 0:
            out.append(str(found))
            i += len(words[found])
        else:
            i += 1
    return ''.join(out)
