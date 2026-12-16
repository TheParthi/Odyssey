import java.util.*;

class Solution {
    private String[] board;
    private String word;
    private boolean[][] used;
    private int R, C;

    public boolean solve(String[] board, String word) {
        this.board = board;
        this.word = word;
        R = board.length;
        C = board[0].length();
        used = new boolean[R][C];
        for (int r = 0; r < R; r++)
            for (int c = 0; c < C; c++)
                if (match(r, c, 0)) return true;
        return false;
    }

    private boolean match(int r, int c, int k) {
        if (k == word.length()) return true;
        if (r < 0 || r >= R || c < 0 || c >= C) return false;
        if (used[r][c] || board[r].charAt(c) != word.charAt(k)) return false;
        used[r][c] = true;
        boolean found = match(r + 1, c, k + 1) || match(r - 1, c, k + 1) || match(r, c + 1, k + 1) || match(r, c - 1, k + 1);
        used[r][c] = false;
        return found;
    }
}
