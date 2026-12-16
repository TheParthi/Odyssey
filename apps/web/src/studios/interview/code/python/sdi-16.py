# Always goes on from the place that is quickest to reach.
def solve(input):
    answers = []
    roads_from = {}  # place -> the roads that leave it
    for road in input["roads"]:
        a = road["a"]
        b = road["b"]
        roads_from.setdefault(a, []).append((b, road["minutes"]))
        roads_from.setdefault(b, []).append((a, road["minutes"]))

    for request in input["requests"]:
        finish = request["finish"]
        time = {request["start"]: 0}  # the best time known for each place
        finished = set()
        answer = -1
        while answer == -1:
            place = None
            for name in time:
                if name not in finished and (place is None or time[name] < time[place]):
                    place = name
            if place is None:
                break
            if place == finish:
                answer = time[place]
            finished.add(place)
            for to, minutes in roads_from.get(place, []):
                arrive = time[place] + minutes
                if to not in time or arrive < time[to]:
                    time[to] = arrive
        answers.append(answer)
    return answers
