import java.util.*;

class Solution {
    private int[][] children;

    public int solve(int[][] children) {
        this.children = children;
        int best = 0;
        for (int u = 0; u < children.length; u++) {
            int top1 = 0, top2 = 0;
            for (int c : children[u]) {
                int h = height(c) + 1;
                if (h > top1) { top2 = top1; top1 = h; }
                else if (h > top2) { top2 = h; }
            }
            best = Math.max(best, top1 + top2);
        }
        return best;
    }

    private int height(int v) {
        int most = 0;
        for (int c : children[v]) most = Math.max(most, height(c) + 1);
        return most;
    }
}
