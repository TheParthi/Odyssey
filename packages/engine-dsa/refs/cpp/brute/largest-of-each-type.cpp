static const Json* largestNumber(const vector<const Json*>& list) {
    const Json* best = nullptr;
    for (auto* x : list) if (best == nullptr || x->num > best->num) best = x;
    return best;
}

static const Json* longestWord(const vector<const Json*>& list) {
    const Json* best = nullptr;
    for (auto* x : list) if (best == nullptr || x->str.size() > best->str.size()) best = x;
    return best;
}

Json solve(Json& tokens) {
    vector<const Json*> numbers, words;
    for (const Json& t : tokens.arr) {
        if (t.kind == Json::Number) numbers.push_back(&t);
        else if (t.kind == Json::String) words.push_back(&t);
    }
    const Json* n = largestNumber(numbers);
    const Json* w = longestWord(words);
    return Json::text("largest number: " + (n == nullptr ? string("none") : to_string((long long)n->num)) + "; longest word: " + (w == nullptr ? string("none") : w->str));
}
