static int ktM, ktN;
static bool ktFound;
static vector<vector<int>> ktBoard;

static void ktVisit(int x, int y, int step) {
    static const int DR[8] = {-2, -1, 2, 1, -2, 1, 2, -1};
    static const int DC[8] = {-1, 2, 1, -2, 1, 2, -1, -2};
    ktBoard[x][y] = step;
    if (step == ktM * ktN - 1) { ktFound = true; return; }
    for (int k = 0; k < 8 && !ktFound; k++) {
        int nx = x + DR[k], ny = y + DC[k];
        if (nx >= 0 && nx < ktM && ny >= 0 && ny < ktN && ktBoard[nx][ny] == -1) ktVisit(nx, ny, step + 1);
    }
    if (!ktFound) ktBoard[x][y] = -1;
}

vector<vector<int>> solve(int m, int n, int r, int c) {
    ktM = m;
    ktN = n;
    ktFound = false;
    ktBoard.assign(m, vector<int>(n, -1));
    ktVisit(r, c, 0);
    if (!ktFound) return {};
    return ktBoard;
}
