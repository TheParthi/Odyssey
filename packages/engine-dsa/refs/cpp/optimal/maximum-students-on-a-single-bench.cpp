int solve(vector<vector<int>>& students) {
    unordered_map<int, unordered_set<int>> benches;
    for (auto& s : students) benches[s[1]].insert(s[0]);
    int best = 0;
    for (auto& g : benches) best = max(best, (int)g.second.size());
    return best;
}
