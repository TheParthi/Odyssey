int solve(vector<vector<int>>& maze, vector<int>& start, vector<int>& destination) {
    int rows = maze.size(), cols = maze[0].size();
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    vector<vector<int>> dist(rows, vector<int>(cols, -1));
    dist[start[0]][start[1]] = 0;
    bool changed = true;
    while (changed) {
        changed = false;
        for (int i = 0; i < rows; i++) {
            for (int j = 0; j < cols; j++) {
                if (dist[i][j] == -1) continue;
                for (auto& d : dirs) {
                    int r = i, c = j, steps = 0;
                    while (r + d[0] >= 0 && r + d[0] < rows && c + d[1] >= 0 && c + d[1] < cols && maze[r + d[0]][c + d[1]] == 0) { r += d[0]; c += d[1]; steps++; }
                    if (dist[r][c] == -1 || dist[i][j] + steps < dist[r][c]) { dist[r][c] = dist[i][j] + steps; changed = true; }
                }
            }
        }
    }
    return dist[destination[0]][destination[1]];
}
