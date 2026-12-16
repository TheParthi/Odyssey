import java.util.*;

class Solution {
    private static final long MOD = 1000000007L;

    private static long c2(long k) {
        return (k * (k - 1) / 2) % MOD;
    }

    public int solve(int[] nums) {
        int n = nums.length;
        Map<Integer, Long> left = new HashMap<>();
        Map<Integer, Long> right = new HashMap<>();
        for (int x : nums) {
            right.merge(x, 1L, Long::sum);
        }
        long count = 0;
        for (int i = 0; i < n; i++) {
            int v = nums[i];
            right.put(v, right.get(v) - 1);
            long lv = left.getOrDefault(v, 0L);
            long rv = right.get(v);
            long ln = i - lv;
            long rn = n - 1 - i - rv;
            long atLeastTwo = c2(i) * c2(n - 1 - i) % MOD;
            atLeastTwo = (atLeastTwo - c2(ln) * c2(rn) % MOD + MOD) % MOD;
            atLeastTwo = (atLeastTwo - lv * ln % MOD * c2(rn) % MOD + MOD) % MOD;
            atLeastTwo = (atLeastTwo - c2(ln) * rv % MOD * rn % MOD + MOD) % MOD;
            long pairsR = c2(rn);
            for (Map.Entry<Integer, Long> en : right.entrySet()) {
                if (en.getKey() != v) {
                    pairsR = (pairsR - c2(en.getValue()) + MOD) % MOD;
                }
            }
            long pairsL = c2(ln);
            for (Map.Entry<Integer, Long> en : left.entrySet()) {
                if (en.getKey() != v) {
                    pairsL = (pairsL - c2(en.getValue()) + MOD) % MOD;
                }
            }
            long oneMore = 0;
            for (Map.Entry<Integer, Long> en : left.entrySet()) {
                int u = en.getKey();
                if (u != v) {
                    long k = en.getValue();
                    long ru = right.getOrDefault(u, 0L);
                    long inner = ((pairsR - ru * (rn - ru) % MOD) % MOD + MOD) % MOD;
                    oneMore = (oneMore + lv * k % MOD * inner) % MOD;
                }
            }
            for (Map.Entry<Integer, Long> en : right.entrySet()) {
                int u = en.getKey();
                if (u != v) {
                    long k = en.getValue();
                    long lu = left.getOrDefault(u, 0L);
                    long inner = ((pairsL - lu * (ln - lu) % MOD) % MOD + MOD) % MOD;
                    oneMore = (oneMore + rv * k % MOD * inner) % MOD;
                }
            }
            count = (count + atLeastTwo + oneMore) % MOD;
            left.put(v, lv + 1);
        }
        return (int) count;
    }
}
