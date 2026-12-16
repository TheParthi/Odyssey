vector<string> solve(string& s) {
    unordered_set<string> seen, added;
    vector<string> repeated;
    for (size_t i = 0; i + 10 <= s.size(); i++) {
        string piece = s.substr(i, 10);
        if (seen.count(piece)) {
            if (added.insert(piece).second) repeated.push_back(piece);
        } else seen.insert(piece);
    }
    return repeated;
}
