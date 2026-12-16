# Delivers at once, or keeps the message until the phone is back.
def solve(input):
    answers = []
    online = set()  # people whose phone is on
    waiting = {}  # person -> messages kept for them

    for request in input["requests"]:
        action = request["action"]
        who = request["who"]
        to = request["to"]
        arrived = []
        if action == "on":
            online.add(who)
            arrived = waiting.pop(who, [])
        elif action == "off":
            online.discard(who)
        else:
            message = who + ": " + request["words"]
            if to in online:
                arrived = [message]
            else:
                waiting.setdefault(to, []).append(message)
        answers.append(arrived)
    return answers
