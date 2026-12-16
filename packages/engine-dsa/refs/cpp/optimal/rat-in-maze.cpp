static void ratGo(const vector<vector<int>>& grid, vector<vector<bool>>& seen, int r, int c, const string& path,
                  vector<string>& out) {
    static const int DR[] = {1, 0, 0, -1}, DC[] = {0, -1, 1, 0};
    static const char NAME[] = {'D', 'L', 'R', 'U'};
    int n = grid.size();
    if (r == n - 1 && c == n - 1) { out.push_back(path); return; }
    seen[r][c] = true;
    for (int m = 0; m < 4; m++) {
        int y = r + DR[m], x = c + DC[m];
        if (y < 0 || y >= n || x < 0 || x >= n || grid[y][x] == 0 || seen[y][x]) continue;
        ratGo(grid, seen, y, x, path + NAME[m], out);
    }
    seen[r][c] = false;
}

vector<string> solve(vector<vector<int>>& grid) {
    int n = grid.size();
    vector<string> out;
    vector<vector<bool>> seen(n, vector<bool>(n, false));
    if (grid[0][0] == 1) ratGo(grid, seen, 0, 0, "", out);
    return out;
}
