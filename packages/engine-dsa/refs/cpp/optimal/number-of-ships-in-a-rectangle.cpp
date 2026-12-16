static bool hasShipsIn(vector<vector<int>>& ships, int tx, int ty, int bx, int by) {
    for (auto& s : ships) if (s[0] >= bx && s[0] <= tx && s[1] >= by && s[1] <= ty) return true;
    return false;
}

static int countShips(vector<vector<int>>& ships, int tx, int ty, int bx, int by) {
    if (bx > tx || by > ty) return 0;
    if (!hasShipsIn(ships, tx, ty, bx, by)) return 0;
    if (tx == bx && ty == by) return 1;
    int mx = (int)floor((tx + bx) / 2.0), my = (int)floor((ty + by) / 2.0);
    return countShips(ships, mx, my, bx, by) + countShips(ships, tx, my, mx + 1, by)
         + countShips(ships, mx, ty, bx, my + 1) + countShips(ships, tx, ty, mx + 1, my + 1);
}

int solve(vector<vector<int>>& ships, vector<int>& topRight, vector<int>& bottomLeft) {
    return countShips(ships, topRight[0], topRight[1], bottomLeft[0], bottomLeft[1]);
}
