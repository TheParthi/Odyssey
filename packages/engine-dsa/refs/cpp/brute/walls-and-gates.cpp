vector<vector<int>> solve(vector<vector<int>>& rooms) {
    int rows = rooms.size(), cols = rooms[0].size();
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    for (int gr = 0; gr < rows; gr++) {
        for (int gc = 0; gc < cols; gc++) {
            if (rooms[gr][gc] != 0) continue;
            vector<vector<bool>> seen(rows, vector<bool>(cols, false));
            seen[gr][gc] = true;
            vector<array<int, 3>> queue{{gr, gc, 0}};
            for (size_t head = 0; head < queue.size(); head++) {
                auto [r, c, d] = queue[head];
                if (d < rooms[r][c]) rooms[r][c] = d;
                for (auto& dd : dirs) {
                    int nr = r + dd[0], nc = c + dd[1];
                    if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
                    if (rooms[nr][nc] <= 0 || seen[nr][nc]) continue;
                    seen[nr][nc] = true;
                    queue.push_back({nr, nc, d + 1});
                }
            }
        }
    }
    return rooms;
}
