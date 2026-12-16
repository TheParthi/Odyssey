import java.util.*;

class Solution {
    public int[][] solve(int[][] heights) {
        int rows = heights.length, cols = heights[0].length;
        int[][] ans = new int[rows][cols];
        int[] st = new int[Math.max(rows, cols)];
        for (int r = 0; r < rows; r++) {
            int sp = 0;
            for (int c = cols - 1; c >= 0; c--) {
                int h = heights[r][c];
                while (sp > 0 && st[sp - 1] < h) { sp--; ans[r][c]++; }
                if (sp > 0) ans[r][c]++;
                while (sp > 0 && st[sp - 1] == h) sp--;
                st[sp++] = h;
            }
        }
        for (int c = 0; c < cols; c++) {
            int sp = 0;
            for (int r = rows - 1; r >= 0; r--) {
                int h = heights[r][c];
                while (sp > 0 && st[sp - 1] < h) { sp--; ans[r][c]++; }
                if (sp > 0) ans[r][c]++;
                while (sp > 0 && st[sp - 1] == h) sp--;
                st[sp++] = h;
            }
        }
        return ans;
    }
}
