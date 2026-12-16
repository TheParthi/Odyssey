import java.util.*;

class Solution {
    public int solve(int[] order) {
        int n = order.length;
        int[] left = new int[n + 2], right = new int[n + 2];
        for (int v = 0; v <= n + 1; v++) { left[v] = v - 1; right[v] = v + 1; }
        int[] below = new int[n + 2], above = new int[n + 2];
        for (int k = n - 1; k >= 0; k--) {
            int x = order[k];
            below[x] = left[x];
            above[x] = right[x];
            right[left[x]] = right[x];
            left[right[x]] = left[x];
        }
        int[] depth = new int[n + 2];
        int best = 0;
        for (int k = 0; k < n; k++) {
            int x = order[k];
            depth[x] = Math.max(depth[below[x]], depth[above[x]]) + 1;
            best = Math.max(best, depth[x]);
        }
        return best;
    }
}
