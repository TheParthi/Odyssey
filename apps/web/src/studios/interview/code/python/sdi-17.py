# A hold counts only until its minute has come.
def solve(input):
    keep = input["keep"]
    answers = []
    holds = {}  # seat -> who holds it, and until when
    sold = set()  # seats that are paid

    for request in input["requests"]:
        minute = request["minute"]
        who = request["who"]
        seat = request["seat"]
        counts = seat in holds and minute < holds[seat]["until"]
        if request["action"] == "hold":
            if seat in sold or counts:
                answers.append("taken")
            else:
                holds[seat] = {"who": who, "until": minute + keep}
                answers.append("held")
        elif counts and holds[seat]["who"] == who:
            sold.add(seat)
            del holds[seat]
            answers.append("sold")
        else:
            answers.append("too late")
    return answers
