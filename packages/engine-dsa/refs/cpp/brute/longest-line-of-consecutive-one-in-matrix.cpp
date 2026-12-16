int solve(vector<vector<int>>& mat) {
    int m = mat.size(), n = mat[0].size();
    int dirs[4][2] = {{0, 1}, {1, 0}, {1, 1}, {1, -1}};
    int best = 0;
    for (int r = 0; r < m; r++)
        for (int c = 0; c < n; c++)
            for (auto& d : dirs) {
                int len = 0;
                while (r + len * d[0] < m && c + len * d[1] >= 0 && c + len * d[1] < n && mat[r + len * d[0]][c + len * d[1]] == 1) len++;
                best = max(best, len);
            }
    return best;
}
