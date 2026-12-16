void lexWalk(int r, int c, const string& path, int n, const vector<string>& grid, string& best, bool& have) {
    string s = path + grid[r][c];
    if (r == n - 1 && c == n - 1) {
        if (!have || s < best) {
            best = s;
            have = true;
        }
        return;
    }
    if (r + 1 < n) lexWalk(r + 1, c, s, n, grid, best, have);
    if (c + 1 < n) lexWalk(r, c + 1, s, n, grid, best, have);
}

string solve(int n, vector<string>& grid) {
    string best;
    bool have = false;
    lexWalk(0, 0, "", n, grid, best, have);
    return best;
}
