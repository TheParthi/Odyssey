vector<vector<int>> solve(vector<vector<int>>& intervals, vector<int>& toBeRemoved) {
    int x = toBeRemoved[0], y = toBeRemoved[1];
    vector<vector<int>> res;
    for (auto& iv : intervals) {
        int a = iv[0], b = iv[1];
        bool open = false;
        int start = 0;
        for (int t = a; t < b; t++) {
            bool keep = t < x || t >= y;
            if (keep && !open) { start = t; open = true; }
            if (!keep && open) { res.push_back({start, t}); open = false; }
        }
        if (open) res.push_back({start, b});
    }
    return res;
}
