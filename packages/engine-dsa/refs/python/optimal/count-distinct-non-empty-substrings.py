def solve(s: str) -> int:
    kids = [{}]
    count = 0
    for i in range(len(s)):
        node = 0
        for j in range(i, len(s)):
            nx = kids[node].get(s[j])
            if nx is None:
                nx = len(kids)
                kids[node][s[j]] = nx
                kids.append({})
                count += 1
            node = nx
    return count
