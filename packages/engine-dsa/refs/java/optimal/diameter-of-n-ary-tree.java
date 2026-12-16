import java.util.*;

class Solution {
    public int solve(int[][] children) {
        int n = children.length;
        int[] order = new int[n];
        int len = 0;
        order[len++] = 0;
        for (int h = 0; h < len; h++) for (int c : children[order[h]]) order[len++] = c;
        int[] height = new int[n];
        int best = 0;
        for (int i = len - 1; i >= 0; i--) {
            int v = order[i], t1 = 0, t2 = 0;
            for (int c : children[v]) {
                int h = height[c] + 1;
                if (h > t1) { t2 = t1; t1 = h; } else if (h > t2) t2 = h;
            }
            height[v] = t1;
            best = Math.max(best, t1 + t2);
        }
        return best;
    }
}
