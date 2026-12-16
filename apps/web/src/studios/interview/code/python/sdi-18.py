# The closest box that has the film and a free place.
def solve(input):
    answers = []
    nearest = sorted(input["boxes"], key=lambda box: box["far"])
    free = {box["name"]: box["room"] for box in nearest}  # box -> places left
    watching = {}  # person -> the box they watch from

    for request in input["requests"]:
        who = request["who"]
        source = "main store"
        if request["action"] == "play":
            for box in nearest:
                if request["film"] in box["films"] and free[box["name"]] > 0:
                    source = box["name"]
                    break
            if source != "main store":
                free[source] -= 1
            watching[who] = source
        else:
            source = watching.pop(who)
            if source != "main store":
                free[source] += 1
        answers.append(source)
    return answers
