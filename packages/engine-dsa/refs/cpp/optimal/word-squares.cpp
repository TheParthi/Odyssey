static void wsPlace(int k, int L, unordered_map<string, vector<string>>& byPrefix, vector<string>& square, vector<vector<string>>& res) {
    if (k == L) { res.push_back(square); return; }
    string prefix;
    for (auto& row : square) prefix += row[k];
    auto it = byPrefix.find(prefix);
    if (it == byPrefix.end()) return;
    for (auto& w : it->second) {
        square.push_back(w);
        wsPlace(k + 1, L, byPrefix, square, res);
        square.pop_back();
    }
}

vector<vector<string>> solve(vector<string>& words) {
    vector<string> sorted = words;
    sort(sorted.begin(), sorted.end());
    int L = sorted[0].size();
    unordered_map<string, vector<string>> byPrefix;
    for (auto& w : sorted)
        for (int p = 0; p <= L; p++) byPrefix[w.substr(0, p)].push_back(w);
    vector<vector<string>> res;
    vector<string> square;
    wsPlace(0, L, byPrefix, square, res);
    return res;
}
