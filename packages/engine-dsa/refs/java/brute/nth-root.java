import java.util.*;

class Solution {
    private long power(long base, int exp, long cap) {
        long p = 1;
        for (int e = 0; e < exp; e++) {
            p *= base;
            if (p > cap) return cap + 1;
        }
        return p;
    }

    public int solve(int N, int M) {
        for (int i = 1; i <= M; i++) {
            long p = power(i, N, M);
            if (p == M) return i;
            if (p > M) break;
        }
        return -1;
    }
}
