int solve(vector<vector<int>>& maze, vector<int>& start, vector<int>& destination) {
    int rows = maze.size(), cols = maze[0].size();
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    vector<vector<int>> dist(rows, vector<int>(cols, -1));
    dist[start[0]][start[1]] = 0;
    priority_queue<array<int, 3>, vector<array<int, 3>>, greater<array<int, 3>>> heap;
    heap.push({0, start[0], start[1]});
    while (!heap.empty()) {
        auto t = heap.top(); heap.pop();
        int d = t[0], y = t[1], x = t[2];
        if (d > dist[y][x]) continue;
        if (y == destination[0] && x == destination[1]) return d;
        for (auto& dd : dirs) {
            int r = y, c = x, steps = 0;
            while (r + dd[0] >= 0 && r + dd[0] < rows && c + dd[1] >= 0 && c + dd[1] < cols && maze[r + dd[0]][c + dd[1]] == 0) { r += dd[0]; c += dd[1]; steps++; }
            if (dist[r][c] == -1 || d + steps < dist[r][c]) { dist[r][c] = d + steps; heap.push({d + steps, r, c}); }
        }
    }
    return -1;
}
