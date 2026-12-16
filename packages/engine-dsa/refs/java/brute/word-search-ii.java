import java.util.*;

class Solution {
    char[][] grid;
    String[] board;
    String word;
    int rows, cols;
    boolean dfs(int y, int x, int k) {
        if (k == word.length()) return true;
        if (y < 0 || x < 0 || y >= rows || x >= cols || grid[y][x] != word.charAt(k)) return false;
        grid[y][x] = '#';
        boolean hit = dfs(y + 1, x, k + 1) || dfs(y - 1, x, k + 1) || dfs(y, x + 1, k + 1) || dfs(y, x - 1, k + 1);
        grid[y][x] = board[y].charAt(x);
        return hit;
    }
    public String[] solve(String[] board, String[] words) {
        this.board = board;
        rows = board.length;
        cols = board[0].length();
        grid = new char[rows][];
        for (int r = 0; r < rows; r++) grid[r] = board[r].toCharArray();
        List<String> found = new ArrayList<>();
        for (String w : words) {
            word = w;
            boolean hit = false;
            for (int r = 0; r < rows && !hit; r++)
                for (int c = 0; c < cols && !hit; c++) hit = dfs(r, c, 0);
            if (hit) found.add(w);
        }
        Collections.sort(found);
        return found.toArray(new String[0]);
    }
}
