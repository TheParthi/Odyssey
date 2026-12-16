vector<int> solve(vector<string>& forest, vector<vector<int>>& queries) {
    int n = forest.size();
    vector<vector<int>> pre(n + 1, vector<int>(n + 1, 0));
    for (int r = 1; r <= n; r++) {
        for (int c = 1; c <= n; c++) {
            int tree = forest[r - 1][c - 1] == '*' ? 1 : 0;
            pre[r][c] = tree + pre[r - 1][c] + pre[r][c - 1] - pre[r - 1][c - 1];
        }
    }
    vector<int> out;
    for (auto& q : queries) {
        int r1 = q[0], c1 = q[1], r2 = q[2], c2 = q[3];
        out.push_back(pre[r2][c2] - pre[r1 - 1][c2] - pre[r2][c1 - 1] + pre[r1 - 1][c1 - 1]);
    }
    return out;
}
