import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int cols = grid[0].length;
        int[] heights = new int[cols];
        int[] st = new int[cols + 1];
        int best = 0;
        for (int[] row : grid) {
            for (int c = 0; c < cols; c++) heights[c] = row[c] == 1 ? heights[c] + 1 : 0;
            int top = 0;
            for (int i = 0; i <= cols; i++) {
                int h = i == cols ? 0 : heights[i];
                while (top > 0 && heights[st[top - 1]] >= h) {
                    int t = st[--top];
                    int left = top > 0 ? st[top - 1] : -1;
                    best = Math.max(best, heights[t] * (i - left - 1));
                }
                st[top++] = i;
            }
        }
        return best;
    }
}
