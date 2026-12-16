vector<string> solve(vector<string>& phrases) {
    unordered_map<string, vector<int>> byFirst;
    for (int j = 0; j < (int)phrases.size(); j++) {
        size_t sp = phrases[j].find(' ');
        byFirst[sp == string::npos ? phrases[j] : phrases[j].substr(0, sp)].push_back(j);
    }
    set<string> found;
    for (int i = 0; i < (int)phrases.size(); i++) {
        size_t sp = phrases[i].rfind(' ');
        string tail = sp == string::npos ? phrases[i] : phrases[i].substr(sp + 1);
        auto it = byFirst.find(tail);
        if (it == byFirst.end()) continue;
        for (int j : it->second)
            if (j != i) found.insert(phrases[i] + phrases[j].substr(tail.size()));
    }
    return vector<string>(found.begin(), found.end());
}
