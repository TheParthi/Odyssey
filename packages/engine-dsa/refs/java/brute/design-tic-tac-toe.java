import java.util.*;

class TicTacToeBrute {
    private final int n;
    private final int[][] board;

    TicTacToeBrute(int n) {
        this.n = n;
        board = new int[n][n];
    }

    int move(int row, int col, int player) {
        board[row][col] = player;
        boolean rowWin = true, colWin = true, diagWin = row == col, antiWin = row + col == n - 1;
        for (int i = 0; i < n; i++) {
            if (board[row][i] != player) rowWin = false;
            if (board[i][col] != player) colWin = false;
            if (board[i][i] != player) diagWin = false;
            if (board[i][n - 1 - i] != player) antiWin = false;
        }
        return rowWin || colWin || diagWin || antiWin ? player : 0;
    }
}

class Solution {
    public int[] solve(int n, int[][] moves) {
        TicTacToeBrute game = new TicTacToeBrute(n);
        int[] out = new int[moves.length];
        for (int i = 0; i < moves.length; i++) out[i] = game.move(moves[i][0], moves[i][1], moves[i][2]);
        return out;
    }
}
