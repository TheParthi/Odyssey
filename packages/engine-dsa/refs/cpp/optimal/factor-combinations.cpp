static void fcBuild(int start, int rem, vector<int>& path, vector<vector<int>>& res) {
    for (int f = start; (long long)f * f <= rem; f++) {
        if (rem % f != 0) continue;
        path.push_back(f);
        fcBuild(f, rem / f, path, res);
        vector<int> row = path;
        row.push_back(rem / f);
        res.push_back(row);
        path.pop_back();
    }
}

vector<vector<int>> solve(int n) {
    vector<vector<int>> res;
    vector<int> path;
    fcBuild(2, n, path, res);
    return res;
}
