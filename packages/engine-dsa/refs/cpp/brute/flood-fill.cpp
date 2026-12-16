vector<vector<int>> solve(vector<vector<int>>& image, int sr, int sc, int newColor) {
    int old = image[sr][sc];
    int rows = image.size(), cols = image[0].size();
    vector<vector<bool>> filled(rows, vector<bool>(cols, false));
    filled[sr][sc] = true;
    int near[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    bool changed = true;
    while (changed) {
        changed = false;
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (filled[r][c] || image[r][c] != old) continue;
                bool any = false;
                for (auto& d : near) {
                    int y = r + d[0], x = c + d[1];
                    if (y >= 0 && y < rows && x >= 0 && x < cols && filled[y][x]) { any = true; break; }
                }
                if (any) {
                    filled[r][c] = true;
                    changed = true;
                }
            }
        }
    }
    vector<vector<int>> out(image);
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++) if (filled[r][c]) out[r][c] = newColor;
    return out;
}
