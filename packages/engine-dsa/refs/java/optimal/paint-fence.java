import java.util.*;

class Solution {
    public int solve(int n, int k) {
        if (n == 1) return k;
        long same = k, diff = (long) k * (k - 1);
        for (int i = 3; i <= n; i++) {
            long ns = diff;
            long nd = (same + diff) * (k - 1);
            same = ns;
            diff = nd;
        }
        return (int) (same + diff);
    }
}
