import java.util.*;

class TicTacToe {
    private final int n;
    private final int[] rows, cols;
    private int diag = 0, anti = 0;

    TicTacToe(int n) {
        this.n = n;
        rows = new int[n];
        cols = new int[n];
    }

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
}

class Solution {
    public int[] solve(int n, int[][] moves) {
        TicTacToe game = new TicTacToe(n);
        int[] results = new int[moves.length];
        for (int i = 0; i < moves.length; i++) results[i] = game.move(moves[i][0], moves[i][1], moves[i][2]);
        return results;
    }
}
