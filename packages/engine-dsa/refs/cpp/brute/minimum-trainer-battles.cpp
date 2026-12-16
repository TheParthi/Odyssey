static int mtbReach(const vector<string>& grid, int sr, int sc) {
    int R = grid.size(), C = grid[0].size();
    vector<vector<int>> dist(R, vector<int>(C, -1));
    dist[sr][sc] = 0;
    vector<pair<int, int>> q = { { sr, sc } };
    int dr[4] = { 1, -1, 0, 0 }, dc[4] = { 0, 0, 1, -1 };
    for (size_t h = 0; h < q.size(); h++) {
        int r = q[h].first, c = q[h].second;
        if (grid[r][c] == 'E') return dist[r][c];
        for (int d = 0; d < 4; d++) {
            int nr = r + dr[d], nc = c + dc[d];
            if (nr >= 0 && nr < R && nc >= 0 && nc < C && grid[nr][nc] != 'T' && dist[nr][nc] == -1) {
                dist[nr][nc] = dist[r][c] + 1;
                q.push_back({ nr, nc });
            }
        }
    }
    return -1;
}

int solve(vector<string>& grid) {
    int R = grid.size(), C = grid[0].size();
    int you = -1, battles = 0;
    for (int i = 0; i < R; i++) for (int j = 0; j < C; j++) if (grid[i][j] == 'S') you = mtbReach(grid, i, j);
    for (int i = 0; i < R; i++) for (int j = 0; j < C; j++) {
        char ch = grid[i][j];
        if (ch >= '1' && ch <= '9') {
            int them = mtbReach(grid, i, j);
            if (them != -1 && them <= you) battles += ch - '0';
        }
    }
    return battles;
}
