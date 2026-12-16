import java.util.*;

class Solution {
    public int[] solve(int[] colors, int[][] queries) {
        int n = colors.length;
        int[][] near = new int[4][n];
        int[] last = {-1, -1, -1, -1}, next = {-1, -1, -1, -1};
        for (int i = 0; i < n; i++) {
            last[colors[i]] = i;
            for (int c = 1; c <= 3; c++) near[c][i] = last[c] == -1 ? -1 : i - last[c];
        }
        for (int i = n - 1; i >= 0; i--) {
            next[colors[i]] = i;
            for (int c = 1; c <= 3; c++)
                if (next[c] != -1 && (near[c][i] == -1 || next[c] - i < near[c][i])) near[c][i] = next[c] - i;
        }
        int[] ans = new int[queries.length];
        for (int q = 0; q < queries.length; q++) ans[q] = near[queries[q][1]][queries[q][0]];
        return ans;
    }
}
