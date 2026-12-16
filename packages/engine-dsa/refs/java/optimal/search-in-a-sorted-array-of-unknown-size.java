import java.util.*;

class Solution {
    private int[] secret;

    private long get(long k) {
        return k >= secret.length ? 2147483647L : secret[(int) k];
    }

    public int solve(int[] secret, int target) {
        this.secret = secret;
        long lo = 0, hi = 1;
        long v = get(hi);
        while (v < target) { lo = hi; hi *= 2; v = get(hi); }
        while (lo <= hi) {
            long mid = lo + (hi - lo) / 2;
            v = get(mid);
            if (v == target) return (int) mid;
            if (v < target) lo = mid + 1; else hi = mid - 1;
        }
        return -1;
    }
}
