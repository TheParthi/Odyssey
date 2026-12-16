int solve(int x, int y) {
    int tx = abs(x), ty = abs(y);
    int top = max(tx, ty) + 2;
    int moves[8][2] = {{1, 2}, {2, 1}, {2, -1}, {1, -2}, {-1, -2}, {-2, -1}, {-2, 1}, {-1, 2}};
    if (tx == 0 && ty == 0) return 0;
    int side = top + 2;
    vector<vector<bool>> seen(side, vector<bool>(side, false));
    seen[1][1] = true;
    vector<pair<int, int>> queue{{0, 0}};
    int steps = 0;
    while (true) {
        vector<pair<int, int>> next;
        for (auto& cur : queue) {
            for (auto& mv : moves) {
                int nx = cur.first + mv[0], ny = cur.second + mv[1];
                if (nx < -1 || ny < -1 || nx > top || ny > top || seen[nx + 1][ny + 1]) continue;
                if (nx == tx && ny == ty) return steps + 1;
                seen[nx + 1][ny + 1] = true;
                next.push_back({nx, ny});
            }
        }
        queue = next;
        steps++;
    }
}
