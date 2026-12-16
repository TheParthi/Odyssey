bool solve(vector<vector<int>>& maze, vector<int>& start, vector<int>& destination) {
    int rows = maze.size(), cols = maze[0].size();
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    vector<vector<bool>> seen(rows, vector<bool>(cols, false));
    deque<pair<int, int>> q = {{start[0], start[1]}};
    seen[start[0]][start[1]] = true;
    while (!q.empty()) {
        auto [cr, cc] = q.front(); q.pop_front();
        if (cr == destination[0] && cc == destination[1]) return true;
        for (auto& d : dirs) {
            int r = cr, c = cc;
            while (r + d[0] >= 0 && r + d[0] < rows && c + d[1] >= 0 && c + d[1] < cols && maze[r + d[0]][c + d[1]] == 0) { r += d[0]; c += d[1]; }
            if (!seen[r][c]) { seen[r][c] = true; q.push_back({r, c}); }
        }
    }
    return false;
}
