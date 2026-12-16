bool solve(vector<int>& nums, vector<vector<int>>& sequences) {
    int n = nums.size();
    vector<vector<int>> next(n + 1);
    vector<int> indeg(n + 1, 0);
    for (auto& s : sequences) {
        for (size_t p = 1; p < s.size(); p++) {
            next[s[p - 1]].push_back(s[p]);
            indeg[s[p]]++;
        }
    }
    deque<int> q;
    for (int v = 1; v <= n; v++) if (indeg[v] == 0) q.push_back(v);
    while (!q.empty()) {
        if (q.size() > 1) return false;
        int v = q.front();
        q.pop_front();
        for (int w : next[v]) if (--indeg[w] == 0) q.push_back(w);
    }
    return true;
}
