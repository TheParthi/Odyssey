# Looks at every free driver and keeps the nearest.
def solve(input):
    answers = []
    place_of = {}  # driver -> where they are
    busy = set()  # drivers on a trip

    for request in input["requests"]:
        action = request["action"]
        who = request["who"]
        x = request["x"]
        y = request["y"]
        if action != "ride":
            place_of[who] = (x, y)
            if action == "done":
                busy.discard(who)
            answers.append("noted")
            continue
        best = "nobody"
        shortest = -1
        for driver in sorted(place_of):
            if driver in busy:
                continue
            way = abs(place_of[driver][0] - x) + abs(place_of[driver][1] - y)
            if shortest == -1 or way < shortest:
                best = driver
                shortest = way
        if best != "nobody":
            busy.add(best)
        answers.append(best)
    return answers
