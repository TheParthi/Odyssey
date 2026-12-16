import java.util.*;

class Solution {
    public int solve(int[] heights) {
        int n = heights.length;
        int[] st = new int[n + 1];
        int top = 0, best = 0;
        for (int i = 0; i <= n; i++) {
            int h = i == n ? 0 : heights[i];
            while (top > 0 && heights[st[top - 1]] >= h) {
                int t = st[--top];
                int left = top > 0 ? st[top - 1] : -1;
                best = Math.max(best, heights[t] * (i - left - 1));
            }
            st[top++] = i;
        }
        return best;
    }
}
