import java.util.*;

class Solution {
    private static final int[] DR = { -2, -1, 2, 1, -2, 1, 2, -1 };
    private static final int[] DC = { -1, 2, 1, -2, 1, 2, -1, -2 };
    private int m, n;
    private int[][] board;
    private boolean found;

    public int[][] solve(int m, int n, int r, int c) {
        this.m = m;
        this.n = n;
        board = new int[m][n];
        for (int[] row : board) Arrays.fill(row, -1);
        visit(r, c, 0);
        return found ? board : new int[0][];
    }

    private void visit(int x, int y, int step) {
        board[x][y] = step;
        if (step == m * n - 1) { found = true; return; }
        for (int k = 0; k < 8 && !found; k++) {
            int nx = x + DR[k], ny = y + DC[k];
            if (nx >= 0 && nx < m && ny >= 0 && ny < n && board[nx][ny] == -1) visit(nx, ny, step + 1);
        }
        if (!found) board[x][y] = -1;
    }
}
