vector<vector<int>> solve(vector<vector<int>>& threats) {
    stable_sort(threats.begin(), threats.end(), [](const vector<int>& p, const vector<int>& q) {
        long long sp = 2LL * p[1] + p[2], sq = 2LL * q[1] + q[2];
        if (sp != sq) return sp > sq;
        return p[0] < q[0];
    });
    return threats;
}
