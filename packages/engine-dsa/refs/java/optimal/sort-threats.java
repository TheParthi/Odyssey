import java.util.*;

class Solution {
    public int[][] solve(int[][] threats) {
        Arrays.sort(threats, (p, q) -> {
            long sp = 2L * p[1] + p[2], sq = 2L * q[1] + q[2];
            if (sp != sq) return Long.compare(sq, sp);
            return Integer.compare(p[0], q[0]);
        });
        return threats;
    }
}
