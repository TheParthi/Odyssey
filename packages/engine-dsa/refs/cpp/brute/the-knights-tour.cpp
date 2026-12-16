struct KnightTourB {
    int m, n;
    vector<vector<int>> board, tour;
    void visit(int x, int y, int step) {
        static const int DR[8] = {-2, -1, 2, 1, -2, 1, 2, -1};
        static const int DC[8] = {-1, 2, 1, -2, 1, 2, -1, -2};
        board[x][y] = step;
        if (step == m * n - 1 && tour.empty()) tour = board;
        for (int k = 0; k < 8; k++) {
            int nx = x + DR[k], ny = y + DC[k];
            if (nx >= 0 && nx < m && ny >= 0 && ny < n && board[nx][ny] == -1) visit(nx, ny, step + 1);
        }
        board[x][y] = -1;
    }
};

vector<vector<int>> solve(int m, int n, int r, int c) {
    KnightTourB k;
    k.m = m; k.n = n;
    k.board.assign(m, vector<int>(n, -1));
    k.visit(r, c, 0);
    return k.tour;
}
