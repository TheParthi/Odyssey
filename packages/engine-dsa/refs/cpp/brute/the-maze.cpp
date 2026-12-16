bool solve(vector<vector<int>>& maze, vector<int>& start, vector<int>& destination) {
    int rows = maze.size(), cols = maze[0].size();
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    vector<vector<bool>> reach(rows, vector<bool>(cols, false));
    reach[start[0]][start[1]] = true;
    bool changed = true;
    while (changed) {
        changed = false;
        for (int i = 0; i < rows; i++) {
            for (int j = 0; j < cols; j++) {
                if (!reach[i][j]) continue;
                for (auto& d : dirs) {
                    int r = i, c = j;
                    while (r + d[0] >= 0 && r + d[0] < rows && c + d[1] >= 0 && c + d[1] < cols && maze[r + d[0]][c + d[1]] == 0) { r += d[0]; c += d[1]; }
                    if (!reach[r][c]) { reach[r][c] = true; changed = true; }
                }
            }
        }
    }
    return reach[destination[0]][destination[1]];
}
