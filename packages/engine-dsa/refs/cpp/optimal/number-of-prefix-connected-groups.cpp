int solve(vector<string>& words, int k) {
    unordered_map<string, int> count;
    for (auto& w : words) {
        if ((int)w.size() < k) continue;
        count[w.substr(0, k)]++;
    }
    int groups = 0;
    for (auto& [p, c] : count) if (c >= 2) groups++;
    return groups;
}
