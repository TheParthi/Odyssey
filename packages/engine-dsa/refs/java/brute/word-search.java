import java.util.*;

class Solution {
    private String[] board;
    private String word;
    private boolean[][] used;

    private boolean walk(int r, int c, String path) {
        path += board[r].charAt(c);
        if (path.length() == word.length()) return path.equals(word);
        used[r][c] = true;
        boolean found = false;
        int[][] next = { { r + 1, c }, { r - 1, c }, { r, c + 1 }, { r, c - 1 } };
        for (int[] p : next) {
            int y = p[0], x = p[1];
            if (y < 0 || y >= board.length || x < 0 || x >= board[0].length() || used[y][x]) continue;
            if (walk(y, x, path)) found = true;
        }
        used[r][c] = false;
        return found;
    }

    public boolean solve(String[] board, String word) {
        this.board = board;
        this.word = word;
        used = new boolean[board.length][board[0].length()];
        for (int r = 0; r < board.length; r++)
            for (int c = 0; c < board[0].length(); c++)
                if (walk(r, c, "")) return true;
        return false;
    }
}
