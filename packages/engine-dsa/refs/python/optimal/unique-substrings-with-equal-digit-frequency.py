def solve(s: str) -> int:
    nxt = [{}]
    counted = [False]
    answer = 0
    n = len(s)
    for i in range(n):
        cnt = [0] * 10
        kinds = 0
        top = 0
        node = 0
        for j in range(i, n):
            d = ord(s[j]) - 48
            if cnt[d] == 0:
                kinds += 1
            cnt[d] += 1
            if cnt[d] > top:
                top = cnt[d]
            child = nxt[node].get(d)
            if child is None:
                nxt.append({})
                counted.append(False)
                child = len(nxt) - 1
                nxt[node][d] = child
            node = child
            if not counted[node] and top * kinds == j - i + 1:
                counted[node] = True
                answer += 1
    return answer
