import java.util.*;

class Solution {
    public int solve(int[] forward, int[] backward, int[] queries) {
        int n = forward.length;
        long total = 0;
        int at = 0;
        for (int to : queries) {
            long ahead = 0, behind = 0;
            int pos = at;
            while (pos != to) {
                ahead += forward[pos];
                pos = (pos + 1) % n;
            }
            pos = at;
            while (pos != to) {
                behind += backward[pos];
                pos = (pos - 1 + n) % n;
            }
            total += Math.min(ahead, behind);
            at = to;
        }
        return (int) total;
    }
}
