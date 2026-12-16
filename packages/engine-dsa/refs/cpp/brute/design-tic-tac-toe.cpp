class TicTacToeBrute {
    int n;
    vector<vector<int>> board;

public:
    TicTacToeBrute(int n) : n(n), board(n, vector<int>(n, 0)) {}

    int move(int row, int col, int player) {
        board[row][col] = player;
        bool rowWin = true, colWin = true, diagWin = row == col, antiWin = row + col == n - 1;
        for (int i = 0; i < n; i++) {
            if (board[row][i] != player) rowWin = false;
            if (board[i][col] != player) colWin = false;
            if (board[i][i] != player) diagWin = false;
            if (board[i][n - 1 - i] != player) antiWin = false;
        }
        return rowWin || colWin || diagWin || antiWin ? player : 0;
    }
};

vector<int> solve(int n, vector<vector<int>>& moves) {
    TicTacToeBrute game(n);
    vector<int> out;
    for (auto& m : moves) out.push_back(game.move(m[0], m[1], m[2]));
    return out;
}
