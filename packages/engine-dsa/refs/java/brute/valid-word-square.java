import java.util.*;

class Solution {
    public boolean solve(String[] words) {
        int size = words.length;
        for (String w : words) size = Math.max(size, w.length());
        char[][] grid = new char[size][size];
        for (int r = 0; r < size; r++) {
            String row = r < words.length ? words[r] : "";
            for (int c = 0; c < size; c++) grid[r][c] = c < row.length() ? row.charAt(c) : '.';
        }
        for (int r = 0; r < size; r++) {
            for (int c = r + 1; c < size; c++) {
                if (grid[r][c] != grid[c][r]) return false;
            }
        }
        return true;
    }
}
