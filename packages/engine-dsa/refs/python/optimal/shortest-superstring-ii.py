def solve(s1: str, s2: str) -> str:
    if s2 in s1:
        return s1
    if s1 in s2:
        return s2

    def overlap(a, b):
        t = b + '#' + a
        pi = [0] * len(t)
        for i in range(1, len(t)):
            j = pi[i - 1]
            while j > 0 and t[i] != t[j]:
                j = pi[j - 1]
            if t[i] == t[j]:
                j += 1
            pi[i] = j
        return pi[-1]

    first = s1 + s2[overlap(s1, s2):]
    second = s2 + s1[overlap(s2, s1):]
    if len(first) != len(second):
        return first if len(first) < len(second) else second
    return min(first, second)
