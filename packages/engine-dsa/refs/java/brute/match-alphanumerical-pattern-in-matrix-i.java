import java.util.*;

class Solution {
    public int[] solve(int[][] board, String[] pattern) {
        int r = pattern.length;
        int c = pattern[0].length();
        for (int i = 0; i + r <= board.length; i++) {
            for (int j = 0; j + c <= board[0].length; j++) {
                if (fits(board, pattern, i, j)) {
                    return new int[] {i, j};
                }
            }
        }
        return new int[] {-1, -1};
    }

    private boolean fits(int[][] board, String[] pattern, int i, int j) {
        int c = pattern[0].length();
        int cells = pattern.length * c;
        for (int a = 0; a < cells; a++) {
            char p = pattern[a / c].charAt(a % c);
            int d = board[i + a / c][j + a % c];
            if (p <= '9' && p - '0' != d) {
                return false;
            }
            for (int b = a + 1; b < cells; b++) {
                char q = pattern[b / c].charAt(b % c);
                int e = board[i + b / c][j + b % c];
                if ((p == q) != (d == e)) {
                    return false;
                }
            }
        }
        return true;
    }
}
