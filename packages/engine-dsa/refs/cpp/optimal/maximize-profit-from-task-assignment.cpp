int solve(vector<int>& workers, vector<vector<int>>& tasks) {
    unordered_map<int, vector<int>> groups;
    for (auto& t : tasks) groups[t[0]].push_back(t[1]);
    for (auto& g : groups) sort(g.second.begin(), g.second.end());
    long long total = 0;
    for (int w : workers) {
        auto it = groups.find(w);
        if (it != groups.end() && !it->second.empty()) { total += it->second.back(); it->second.pop_back(); }
    }
    long long extra = 0;
    for (auto& g : groups) if (!g.second.empty()) extra = max(extra, (long long)g.second.back());
    return (int)(total + extra);
}
