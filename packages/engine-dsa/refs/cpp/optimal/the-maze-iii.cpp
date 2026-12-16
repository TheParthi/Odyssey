string solve(vector<vector<int>>& maze, vector<int>& ball, vector<int>& hole) {
    int rows = maze.size(), cols = maze[0].size();
    int dirs[4][2] = {{1, 0}, {0, -1}, {0, 1}, {-1, 0}};
    const char* letters = "dlru";
    vector<vector<int>> dist(rows, vector<int>(cols, INT_MAX));
    vector<vector<string>> path(rows, vector<string>(cols, ""));
    dist[ball[0]][ball[1]] = 0;
    typedef tuple<int, string, int, int> St;
    priority_queue<St, vector<St>, greater<St>> pq;
    pq.push({0, "", ball[0], ball[1]});
    while (!pq.empty()) {
        auto [d, p, row, col] = pq.top();
        pq.pop();
        if (row == hole[0] && col == hole[1]) return p;
        if (d > dist[row][col] || (d == dist[row][col] && p > path[row][col])) continue;
        for (int k = 0; k < 4; k++) {
            int dr = dirs[k][0], dc = dirs[k][1];
            int r = row, c = col, steps = 0;
            while (r + dr >= 0 && r + dr < rows && c + dc >= 0 && c + dc < cols && maze[r + dr][c + dc] == 0 && !(r == hole[0] && c == hole[1])) {
                r += dr;
                c += dc;
                steps++;
            }
            string np = p + letters[k];
            int nd = d + steps;
            if (nd < dist[r][c] || (nd == dist[r][c] && np < path[r][c])) {
                dist[r][c] = nd;
                path[r][c] = np;
                pq.push({nd, np, r, c});
            }
        }
    }
    return "impossible";
}
