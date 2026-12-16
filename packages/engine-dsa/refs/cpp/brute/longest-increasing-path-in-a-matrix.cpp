static int lipWalkB(vector<vector<int>>& m, int r, int c) {
    static const int dr[4] = {1, -1, 0, 0}, dc[4] = {0, 0, 1, -1};
    int longest = 1, rows = m.size(), cols = m[0].size();
    for (int k = 0; k < 4; k++) {
        int nr = r + dr[k], nc = c + dc[k];
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && m[nr][nc] > m[r][c]) longest = max(longest, 1 + lipWalkB(m, nr, nc));
    }
    return longest;
}

int solve(vector<vector<int>>& matrix) {
    int rows = matrix.size(), cols = matrix[0].size(), best = 0;
    for (int i = 0; i < rows; i++) for (int j = 0; j < cols; j++) best = max(best, lipWalkB(matrix, i, j));
    return best;
}
