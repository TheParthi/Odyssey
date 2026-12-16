vector<int> solve(vector<vector<int>>& books) {
    map<int, int> delta;
    vector<int> out;
    for (auto& b : books) {
        delta[b[0]]++;
        delta[b[1]]--;
        int live = 0, best = 0;
        for (auto& [t, v] : delta) { live += v; best = max(best, live); }
        out.push_back(best);
    }
    return out;
}
