import java.util.*;

class Solution {
    public int solve(int[] lane1, int[] lane2) {
        int n = lane1.length;
        long NEG = Long.MIN_VALUE / 4;
        long[][] next = { { NEG, NEG, NEG }, { NEG, NEG, NEG } };
        long best = NEG;
        for (int i = n - 1; i >= 0; i--) {
            long[][] cur = new long[2][3];
            for (int lane = 0; lane < 2; lane++) {
                long v = lane == 0 ? lane1[i] : lane2[i];
                for (int k = 0; k < 3; k++) {
                    long go = Math.max(0, next[lane][k]);
                    if (k > 0) go = Math.max(go, next[1 - lane][k - 1]);
                    cur[lane][k] = v + go;
                }
            }
            best = Math.max(best, Math.max(cur[0][2], cur[1][1]));
            next = cur;
        }
        return (int) best;
    }
}
