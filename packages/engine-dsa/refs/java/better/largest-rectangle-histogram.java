import java.util.*;

class Solution {
    public int solve(int[] heights) {
        int n = heights.length;
        int[] left = new int[n];
        int[] right = new int[n];
        int[] st = new int[n];
        int top = 0;
        for (int i = 0; i < n; i++) {
            while (top > 0 && heights[st[top - 1]] >= heights[i]) top--;
            left[i] = top > 0 ? st[top - 1] : -1;
            st[top++] = i;
        }
        top = 0;
        for (int i = n - 1; i >= 0; i--) {
            while (top > 0 && heights[st[top - 1]] >= heights[i]) top--;
            right[i] = top > 0 ? st[top - 1] : n;
            st[top++] = i;
        }
        long best = 0;
        for (int i = 0; i < n; i++) best = Math.max(best, (long) heights[i] * (right[i] - left[i] - 1));
        return (int) best;
    }
}
