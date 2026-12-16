import java.util.*;

class Solution {
    public long[] solve(int n) {
        List<Long> out = new ArrayList<>();
        if (n == 0) out.add(1L);
        for (int k = 1; k <= n; k++) {
            long f = 1;
            for (int m = 2; m <= k; m++) f *= m;
            out.add(f);
        }
        long[] res = new long[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
