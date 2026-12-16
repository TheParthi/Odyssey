struct MazeRoller {
    vector<vector<int>>& maze;
    vector<int>& hole;
    int rows, cols;
    vector<vector<bool>> onPath;
    long long best = LLONG_MAX;
    string bestPath = "impossible";
    MazeRoller(vector<vector<int>>& m, vector<int>& h) : maze(m), hole(h), rows(m.size()), cols(m[0].size()), onPath(m.size(), vector<bool>(m[0].size(), false)) {}

    void roll(int row, int col, long long dist, const string& path) {
        static const int DIRS[4][2] = {{1, 0}, {0, -1}, {0, 1}, {-1, 0}};
        static const char LETTERS[4] = {'d', 'l', 'r', 'u'};
        if (row == hole[0] && col == hole[1]) {
            if (dist < best || (dist == best && path < bestPath)) {
                best = dist;
                bestPath = path;
            }
            return;
        }
        onPath[row][col] = true;
        for (int k = 0; k < 4; k++) {
            int dr = DIRS[k][0], dc = DIRS[k][1];
            int r = row, c = col, steps = 0;
            while (r + dr >= 0 && r + dr < rows && c + dc >= 0 && c + dc < cols && maze[r + dr][c + dc] == 0 && !(r == hole[0] && c == hole[1])) {
                r += dr;
                c += dc;
                steps++;
            }
            if (steps > 0 && !onPath[r][c] && dist + steps <= best) roll(r, c, dist + steps, path + LETTERS[k]);
        }
        onPath[row][col] = false;
    }
};

string solve(vector<vector<int>>& maze, vector<int>& ball, vector<int>& hole) {
    MazeRoller m(maze, hole);
    m.roll(ball[0], ball[1], 0, "");
    return m.bestPath;
}
