import java.util.*;

class Solution {
    public int solve(int[] cost, int[][] discount, int k) {
        int[] all = cost.clone();
        Arrays.sort(all);
        int[] b = Arrays.copyOf(all, k);
        int full = 1 << k;
        long[] save = new long[full];
        for (int mask = 1; mask < full; mask++) {
            int low = Integer.numberOfTrailingZeros(mask);
            save[mask] = save[mask ^ (1 << low)];
            for (int sub = mask; sub > 0; sub = (sub - 1) & mask) {
                if (((sub >> low) & 1) == 0) continue;
                int[] idx = new int[Integer.bitCount(sub)];
                int c = 0;
                for (int t = 0; t < k; t++) if (((sub >> t) & 1) != 0) idx[c++] = t;
                for (int[] d : discount) if (d[0] == idx.length) save[mask] = Math.max(save[mask], save[mask ^ sub] + b[idx[d[1] - 1]]);
            }
        }
        long total = 0;
        for (int x : b) total += x;
        return (int) (total - save[full - 1]);
    }
}
