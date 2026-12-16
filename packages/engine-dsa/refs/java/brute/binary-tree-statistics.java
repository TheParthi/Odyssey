import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges) {
        if (n == 0) return new int[]{-1, 0, 0, 0};
        int height = 0, leaves = 0;
        for (int v = 0; v < n; v++) {
            int depth = 0, cur = v;
            while (cur != 0) {
                for (int[] e : edges) {
                    if (e[1] == cur) { cur = e[0]; break; }
                }
                depth++;
            }
            height = Math.max(height, depth);
            boolean hasChild = false;
            for (int[] e : edges) if (e[0] == v) { hasChild = true; break; }
            if (!hasChild) leaves++;
        }
        return new int[]{height, n, leaves, n - leaves};
    }
}
