def solve(n: int) -> str:
    teams = [str(t) for t in range(1, n + 1)]
    while len(teams) > 1:
        nxt = []
        while teams:
            strong = teams.pop(0)
            weak = teams.pop()
            nxt.append('(' + strong + ',' + weak + ')')
        teams = nxt
    return teams[0]
