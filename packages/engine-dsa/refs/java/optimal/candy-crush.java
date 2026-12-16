import java.util.*;

class Solution {
    public int[][] solve(int[][] board) {
        int m = board.length, n = board[0].length;
        while (true) {
            boolean found = false;
            for (int r = 0; r < m; r++) {
                for (int c = 0; c + 2 < n; c++) {
                    int v = Math.abs(board[r][c]);
                    if (v != 0 && Math.abs(board[r][c + 1]) == v && Math.abs(board[r][c + 2]) == v) {
                        board[r][c] = board[r][c + 1] = board[r][c + 2] = -v;
                        found = true;
                    }
                }
            }
            for (int r = 0; r + 2 < m; r++) {
                for (int c = 0; c < n; c++) {
                    int v = Math.abs(board[r][c]);
                    if (v != 0 && Math.abs(board[r + 1][c]) == v && Math.abs(board[r + 2][c]) == v) {
                        board[r][c] = board[r + 1][c] = board[r + 2][c] = -v;
                        found = true;
                    }
                }
            }
            if (!found) break;
            for (int c = 0; c < n; c++) {
                int write = m - 1;
                for (int r = m - 1; r >= 0; r--) {
                    if (board[r][c] > 0) board[write--][c] = board[r][c];
                }
                while (write >= 0) board[write--][c] = 0;
            }
        }
        return board;
    }
}
