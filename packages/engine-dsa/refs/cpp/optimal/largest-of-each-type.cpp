Json solve(Json& tokens) {
    bool haveNum = false, haveWord = false;
    double bestNum = 0;
    string bestWord;
    for (const Json& t : tokens.arr) {
        if (t.kind == Json::String) {
            if (!haveWord || t.str.size() > bestWord.size()) { bestWord = t.str; haveWord = true; }
        } else if (t.kind == Json::Number) {
            if (!haveNum || t.num > bestNum) { bestNum = t.num; haveNum = true; }
        }
    }
    string n = haveNum ? to_string((long long) bestNum) : "none";
    string w = haveWord ? bestWord : "none";
    return Json::text("largest number: " + n + "; longest word: " + w);
}
