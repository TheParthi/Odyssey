bool gameWins(const string& t, unordered_map<string, bool>& memo) {
    auto it = memo.find(t);
    if (it != memo.end()) return it->second;
    bool result = false;
    for (size_t i = 0; i + 1 < t.size(); i++) {
        if (t[i] == t[i + 1]) continue;
        string next = t.substr(0, i) + t.substr(i + 2);
        if (!gameWins(next, memo)) {
            result = true;
            break;
        }
    }
    memo[t] = result;
    return result;
}

bool solve(string& s) {
    unordered_map<string, bool> memo;
    return gameWins(s, memo);
}
