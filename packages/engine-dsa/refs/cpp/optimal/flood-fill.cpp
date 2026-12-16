vector<vector<int>> solve(vector<vector<int>>& image, int sr, int sc, int newColor) {
    int old = image[sr][sc];
    if (old == newColor) return image;
    int rows = image.size(), cols = image[0].size();
    image[sr][sc] = newColor;
    queue<pair<int, int>> q;
    q.push({sr, sc});
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    while (!q.empty()) {
        auto [r, c] = q.front(); q.pop();
        for (auto& d : dirs) {
            int y = r + d[0], x = c + d[1];
            if (y >= 0 && y < rows && x >= 0 && x < cols && image[y][x] == old) {
                image[y][x] = newColor;
                q.push({y, x});
            }
        }
    }
    return image;
}
