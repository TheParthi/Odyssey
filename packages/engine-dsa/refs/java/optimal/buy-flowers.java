import java.util.*;

class Solution {
    public int solve(int[] cost, int[][] discount, int k) {
        int[] all = cost.clone();
        Arrays.sort(all);
        long total = 0;
        for (int i = 0; i < k; i++) total += all[i];
        // state (s = paid flowers still available to fill groups, p = free slots owed), value = best savings
        Map<Long, Long> dp = new HashMap<>();
        dp.put(0L, 0L);
        final long B = 1L << 20;
        for (int i = k - 1; i >= 0; i--) {
            Map<Long, Long> next = new HashMap<>();
            for (Map.Entry<Long, Long> e : dp.entrySet()) {
                long s = e.getKey() / B, p = e.getKey() % B, val = e.getValue();
                next.merge((s + 1) * B + p, val, Math::max);
                if (p > 0) next.merge(s * B + p - 1, val, Math::max);
                for (int[] d : discount) {
                    int x = d[0], y = d[1];
                    if (s >= x - y) next.merge((s - (x - y)) * B + p + y - 1, val + all[i], Math::max);
                }
            }
            dp = next;
        }
        long best = 0;
        for (Map.Entry<Long, Long> e : dp.entrySet()) if (e.getKey() % B == 0 && e.getValue() > best) best = e.getValue();
        return (int) (total - best);
    }
}
