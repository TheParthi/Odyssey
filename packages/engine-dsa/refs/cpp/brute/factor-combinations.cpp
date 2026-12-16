static void buildFCB(int start, int rem, vector<int>& path, vector<vector<int>>& res) {
    for (int f = start; f <= rem; f++) {
        if (rem % f != 0) continue;
        path.push_back(f);
        if (f == rem) { if (path.size() >= 2) res.push_back(path); }
        else buildFCB(f, rem / f, path, res);
        path.pop_back();
    }
}

vector<vector<int>> solve(int n) {
    vector<vector<int>> res;
    vector<int> path;
    buildFCB(2, n, path, res);
    return res;
}
