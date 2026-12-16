struct RoomRobotB {
    vector<vector<int>>& room;
    int r, c, dir = 0;
    vector<vector<int>> cleaned;
    RoomRobotB(vector<vector<int>>& rm, int row, int col) : room(rm), r(row), c(col) {}
    bool move() {
        static const int DR[4] = {-1, 0, 1, 0}, DC[4] = {0, 1, 0, -1};
        int nr = r + DR[dir], nc = c + DC[dir];
        if (nr < 0 || nr >= (int)room.size() || nc < 0 || nc >= (int)room[nr].size() || room[nr][nc] != 1) return false;
        r = nr;
        c = nc;
        return true;
    }
    void turnRight() { dir = (dir + 1) % 4; }
    void clean() { cleaned.push_back({r, c}); }
};

vector<vector<int>> solve(vector<vector<int>>& room, int row, int col) {
    static const int DR[4] = {-1, 0, 1, 0}, DC[4] = {0, 1, 0, -1};
    RoomRobotB robot(room, row, col);
    int heading = 0;
    auto face = [&](int d) { while (heading != d) { robot.turnRight(); heading = (heading + 1) % 4; } };
    set<pair<int, int>> seen = {{0, 0}};
    vector<vector<int>> paths = {{}};
    size_t head = 0;
    while (head < paths.size()) {
        vector<int> path = paths[head++];
        int pr = 0, pc = 0;
        for (int d : path) { face(d); robot.move(); pr += DR[d]; pc += DC[d]; }
        robot.clean();
        for (int d = 0; d < 4; d++) {
            pair<int, int> key = {pr + DR[d], pc + DC[d]};
            if (!seen.count(key)) {
                seen.insert(key);
                face(d);
                if (robot.move()) {
                    vector<int> next = path;
                    next.push_back(d);
                    paths.push_back(next);
                    face((d + 2) % 4);
                    robot.move();
                }
            }
        }
        for (int s = (int)path.size() - 1; s >= 0; s--) { face((path[s] + 2) % 4); robot.move(); }
    }
    vector<vector<int>> out = robot.cleaned;
    sort(out.begin(), out.end());
    return out;
}
