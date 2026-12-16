static bool oneApartW(const string& a, const string& b) {
    int diff = 0;
    for (size_t i = 0; i < a.size(); i++) {
        if (i >= b.size() || a[i] != b[i]) diff++;
    }
    return diff == 1;
}

int solve(string& startWord, string& targetWord, vector<string>& wordList) {
    unordered_set<string> used{startWord};
    queue<pair<string, int>> q;
    q.push({startWord, 1});
    while (!q.empty()) {
        auto [word, steps] = q.front();
        q.pop();
        if (word == targetWord) return steps;
        for (auto& other : wordList) {
            if (!used.count(other) && oneApartW(word, other)) {
                used.insert(other);
                q.push({other, steps + 1});
            }
        }
    }
    return 0;
}
