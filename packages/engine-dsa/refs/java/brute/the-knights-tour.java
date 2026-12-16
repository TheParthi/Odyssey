class Solution {
    static final int[] DR = {-2, -1, 2, 1, -2, 1, 2, -1};
    static final int[] DC = {-1, 2, 1, -2, 1, 2, -1, -2};
    int m, n; int[][] board, tour = null;
    void visit(int x, int y, int step) {
        board[x][y] = step;
        if (step == m * n - 1 && tour == null) {
            tour = new int[m][];
            for (int i = 0; i < m; i++) tour[i] = board[i].clone();
        }
        for (int k = 0; k < 8; k++) {
            int nx = x + DR[k], ny = y + DC[k];
            if (nx >= 0 && nx < m && ny >= 0 && ny < n && board[nx][ny] == -1) visit(nx, ny, step + 1);
        }
        board[x][y] = -1;
    }
    public int[][] solve(int m, int n, int r, int c) {
        this.m = m; this.n = n; board = new int[m][n];
        for (int[] row : board) java.util.Arrays.fill(row, -1);
        visit(r, c, 0);
        return tour == null ? new int[0][] : tour;
    }
}
