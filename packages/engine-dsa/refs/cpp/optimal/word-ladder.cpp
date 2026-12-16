int solve(string& startWord, string& targetWord, vector<string>& wordList) {
    unordered_set<string> unused(wordList.begin(), wordList.end());
    unused.erase(startWord);
    queue<pair<string, int>> q;
    q.push({startWord, 1});
    while (!q.empty()) {
        auto [word, steps] = q.front(); q.pop();
        if (word == targetWord) return steps;
        for (size_t i = 0; i < word.size(); i++) {
            string next = word;
            for (char c = 'a'; c <= 'z'; c++) {
                next[i] = c;
                if (unused.erase(next)) q.push({next, steps + 1});
            }
        }
    }
    return 0;
}
