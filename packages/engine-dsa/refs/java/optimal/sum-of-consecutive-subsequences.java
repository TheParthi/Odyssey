import java.util.*;

class Solution {
    public int solve(int[] nums) {
        final long MOD = 1000000007L;
        Map<Integer, Long> uc = new HashMap<>(), us = new HashMap<>(), dc = new HashMap<>(), ds = new HashMap<>();
        long total = 0;
        for (int x : nums) {
            long c = (uc.getOrDefault(x - 1, 0L) + 1) % MOD;
            long s = (us.getOrDefault(x - 1, 0L) + (long) x * c) % MOD;
            uc.put(x, (uc.getOrDefault(x, 0L) + c) % MOD);
            us.put(x, (us.getOrDefault(x, 0L) + s) % MOD);
            total = (total + s) % MOD;
            c = (dc.getOrDefault(x + 1, 0L) + 1) % MOD;
            s = (ds.getOrDefault(x + 1, 0L) + (long) x * c) % MOD;
            dc.put(x, (dc.getOrDefault(x, 0L) + c) % MOD);
            ds.put(x, (ds.getOrDefault(x, 0L) + s) % MOD);
            total = ((total + s - x) % MOD + MOD) % MOD;
        }
        return (int) total;
    }
}
