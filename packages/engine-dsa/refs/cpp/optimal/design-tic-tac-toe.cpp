class TicTacToe {
    int n;
    vector<int> rows, cols;
    int diag = 0, anti = 0;

public:
    TicTacToe(int n) : n(n), rows(n, 0), cols(n, 0) {}

    int move(int row, int col, int player) {
        int add = player == 1 ? 1 : -1;
        rows[row] += add;
        cols[col] += add;
        if (row == col) diag += add;
        if (row + col == n - 1) anti += add;
        int goal = add * n;
        if (rows[row] == goal || cols[col] == goal || diag == goal || anti == goal) return player;
        return 0;
    }
};

vector<int> solve(int n, vector<vector<int>>& moves) {
    TicTacToe game(n);
    vector<int> results;
    for (auto& m : moves) results.push_back(game.move(m[0], m[1], m[2]));
    return results;
}
