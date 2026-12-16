vector<vector<int>> solve(vector<vector<int>>& intervals, vector<int>& toBeRemoved) {
    int x = toBeRemoved[0], y = toBeRemoved[1];
    vector<vector<int>> res;
    for (auto& iv : intervals) {
        int a = iv[0], b = iv[1];
        if (b <= x || a >= y) { res.push_back({a, b}); continue; }
        if (a < x) res.push_back({a, x});
        if (b > y) res.push_back({y, b});
    }
    return res;
}
