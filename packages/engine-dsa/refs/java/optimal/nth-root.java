import java.util.*;

class Solution {
    public int solve(int N, int M) {
        int lo = 1, hi = M;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            long p = power(mid, N, M);
            if (p == M) return mid;
            if (p < M) lo = mid + 1;
            else hi = mid - 1;
        }
        return -1;
    }

    // mid^N, stopping as soon as it exceeds M (returns M + 1 then).
    private long power(long base, int exp, long cap) {
        long p = 1;
        for (int i = 0; i < exp; i++) {
            p *= base;
            if (p > cap) return cap + 1;
        }
        return p;
    }
}
