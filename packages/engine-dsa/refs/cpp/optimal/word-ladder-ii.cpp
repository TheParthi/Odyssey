static void backLadder(string word, const string& startWord, unordered_map<string, int>& level,
                       vector<string>& path, vector<vector<string>>& paths) {
    if (word == startWord) {
        paths.push_back(vector<string>(path.rbegin(), path.rend()));
        return;
    }
    int want = level[word] - 1;
    string prev = word;
    for (size_t i = 0; i < word.size(); i++) {
        char orig = prev[i];
        for (char c = 'a'; c <= 'z'; c++) {
            prev[i] = c;
            auto it = level.find(prev);
            if (it != level.end() && it->second == want) {
                path.push_back(prev);
                backLadder(path.back(), startWord, level, path, paths);
                path.pop_back();
            }
        }
        prev[i] = orig;
    }
}

vector<vector<string>> solve(string& startWord, string& targetWord, vector<string>& wordList) {
    unordered_map<string, int> level = {{startWord, 1}};
    unordered_set<string> unused(wordList.begin(), wordList.end());
    unused.erase(startWord);
    queue<string> q;
    q.push(startWord);
    while (!q.empty()) {
        string word = q.front(); q.pop();
        if (word == targetWord) break;
        for (size_t i = 0; i < word.size(); i++) {
            string next = word;
            for (char c = 'a'; c <= 'z'; c++) {
                next[i] = c;
                if (unused.erase(next)) {
                    level[next] = level[word] + 1;
                    q.push(next);
                }
            }
        }
    }
    if (!level.count(targetWord)) return {};
    vector<vector<string>> paths;
    vector<string> path = {targetWord};
    backLadder(targetWord, startWord, level, path, paths);
    auto joinWords = [](const vector<string>& p) {
        string s;
        for (size_t i = 0; i < p.size(); i++) { if (i) s += ' '; s += p[i]; }
        return s;
    };
    sort(paths.begin(), paths.end(), [&](const vector<string>& a, const vector<string>& b) {
        return joinWords(a) < joinWords(b);
    });
    return paths;
}
