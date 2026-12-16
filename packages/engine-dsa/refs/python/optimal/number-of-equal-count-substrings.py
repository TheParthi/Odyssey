def solve(s: str, count: int) -> int:
    answer = 0
    n = len(s)
    for u in range(1, 27):
        length = u * count
        if length > n:
            break
        freq = [0] * 26
        exact = 0
        for j in range(n):
            a = ord(s[j]) - 97
            freq[a] += 1
            if freq[a] == count:
                exact += 1
            elif freq[a] == count + 1:
                exact -= 1
            i = j - length
            if i >= 0:
                b = ord(s[i]) - 97
                freq[b] -= 1
                if freq[b] == count:
                    exact += 1
                elif freq[b] == count - 1:
                    exact -= 1
            if exact == u:
                answer += 1
    return answer
