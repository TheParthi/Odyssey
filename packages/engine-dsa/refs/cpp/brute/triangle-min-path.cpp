static int triBest(const vector<vector<int>>& t, int r, int c) {
    if (r == (int)t.size() - 1) return t[r][c];
    return t[r][c] + min(triBest(t, r + 1, c), triBest(t, r + 1, c + 1));
}

int solve(vector<vector<int>>& triangle) {
    return triBest(triangle, 0, 0);
}
