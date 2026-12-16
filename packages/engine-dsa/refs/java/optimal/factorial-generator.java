import java.util.*;

class Solution {
    public long[] solve(int n) {
        long[] out = new long[n == 0 ? 1 : n];
        long f = 1;
        if (n == 0) out[0] = f;
        for (int k = 1; k <= n; k++) {
            f *= k;
            out[k - 1] = f;
        }
        return out;
    }
}
