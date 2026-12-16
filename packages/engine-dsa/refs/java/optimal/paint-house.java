import java.util.*;

class Solution {
    public int solve(int[][] costs) {
        int r = costs[0][0], g = costs[0][1], b = costs[0][2];
        for (int i = 1; i < costs.length; i++) {
            int nr = costs[i][0] + Math.min(g, b);
            int ng = costs[i][1] + Math.min(r, b);
            int nb = costs[i][2] + Math.min(r, g);
            r = nr;
            g = ng;
            b = nb;
        }
        return Math.min(r, Math.min(g, b));
    }
}
