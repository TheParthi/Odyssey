static void ratGo(const vector<vector<int>>& grid, vector<vector<bool>>& seen, int r, int c, const string& path, vector<string>& out) {
    int n = grid.size();
    if (r < 0 || r >= n || c < 0 || c >= n) return;
    if (grid[r][c] == 0 || seen[r][c]) return;
    if (r == n - 1 && c == n - 1) {
        out.push_back(path);
        return;
    }
    seen[r][c] = true;
    ratGo(grid, seen, r - 1, c, path + "U", out);
    ratGo(grid, seen, r, c + 1, path + "R", out);
    ratGo(grid, seen, r + 1, c, path + "D", out);
    ratGo(grid, seen, r, c - 1, path + "L", out);
    seen[r][c] = false;
}

vector<string> solve(vector<vector<int>>& grid) {
    int n = grid.size();
    vector<vector<bool>> seen(n, vector<bool>(n, false));
    vector<string> out;
    ratGo(grid, seen, 0, 0, "", out);
    sort(out.begin(), out.end());
    return out;
}
