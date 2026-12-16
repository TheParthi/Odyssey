# Rings once for each busy time that lasts too long.
def solve(input):
    above = input["above"]
    minutes = input["minutes"]
    answers = []
    since = {}  # computer -> when its busy time began
    told = set()  # computers Ana already knows about

    for request in input["requests"]:
        computer = request["computer"]
        minute = request["minute"]
        if request["busy"] <= above:
            since.pop(computer, None)
            told.discard(computer)
            answers.append("fine")
            continue
        if computer not in since:
            since[computer] = minute
        if minute - since[computer] < minutes:
            answers.append("watch")
        elif computer in told:
            answers.append("told")
        else:
            told.add(computer)
            answers.append("alarm")
    return answers
