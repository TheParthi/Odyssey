int solve(vector<vector<int>>& mat) {
    int m = mat.size(), n = mat[0].size();
    vector<vector<int>> hor(m, vector<int>(n, 0)), ver = hor, dia = hor, anti = hor;
    int best = 0;
    for (int r = 0; r < m; r++) {
        for (int c = 0; c < n; c++) {
            if (mat[r][c] == 1) {
                hor[r][c] = c > 0 ? hor[r][c - 1] + 1 : 1;
                ver[r][c] = r > 0 ? ver[r - 1][c] + 1 : 1;
                dia[r][c] = r > 0 && c > 0 ? dia[r - 1][c - 1] + 1 : 1;
                anti[r][c] = r > 0 && c + 1 < n ? anti[r - 1][c + 1] + 1 : 1;
                best = max({best, hor[r][c], ver[r][c], dia[r][c], anti[r][c]});
            }
        }
    }
    return best;
}
