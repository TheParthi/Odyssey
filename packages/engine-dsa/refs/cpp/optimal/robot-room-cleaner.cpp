struct RoomRobot {
    vector<vector<int>>& room;
    int r, c, dir = 0;
    vector<vector<int>> cleaned;
    set<pair<int, int>> done;
    RoomRobot(vector<vector<int>>& rm, int row, int col) : room(rm), r(row), c(col) {}
    bool move() {
        static const int DR[4] = {-1, 0, 1, 0}, DC[4] = {0, 1, 0, -1};
        int nr = r + DR[dir], nc = c + DC[dir];
        if (nr < 0 || nr >= (int)room.size() || nc < 0 || nc >= (int)room[nr].size() || room[nr][nc] != 1) return false;
        r = nr;
        c = nc;
        return true;
    }
    void turnRight() { dir = (dir + 1) % 4; }
    void clean() { if (done.insert({r, c}).second) cleaned.push_back({r, c}); }
};

static void rrGoBack(RoomRobot& robot) {
    robot.turnRight();
    robot.turnRight();
    robot.move();
    robot.turnRight();
    robot.turnRight();
}

static void rrExplore(RoomRobot& robot, set<pair<int, int>>& seen, int r, int c, int dir) {
    static const int DR[4] = {-1, 0, 1, 0}, DC[4] = {0, 1, 0, -1};
    seen.insert({r, c});
    robot.clean();
    for (int k = 0; k < 4; k++) {
        int nd = (dir + k) % 4, nr = r + DR[nd], nc = c + DC[nd];
        if (!seen.count({nr, nc}) && robot.move()) {
            rrExplore(robot, seen, nr, nc, nd);
            rrGoBack(robot);
        }
        robot.turnRight();
    }
}

vector<vector<int>> solve(vector<vector<int>>& room, int row, int col) {
    RoomRobot robot(room, row, col);
    set<pair<int, int>> seen;
    rrExplore(robot, seen, 0, 0, 0);
    vector<vector<int>> out = robot.cleaned;
    sort(out.begin(), out.end());
    return out;
}
