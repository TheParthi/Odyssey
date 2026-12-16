import java.util.*;

class Solution {
    static long c2(long k) { return k * (k - 1) / 2; }

    public int solve(int[] nums) {
        final long MOD = 1_000_000_007L;
        int n = nums.length;
        Map<Integer, Long> left = new HashMap<>(), right = new HashMap<>();
        for (int x : nums) right.merge(x, 1L, Long::sum);
        long ll = 0, rr = 0, lr = 0, llr = 0, lrr = 0;
        for (long x : right.values()) rr += x * x;
        long count = 0;
        for (int i = 0; i < n; i++) {
            int v = nums[i];
            long lv = left.getOrDefault(v, 0L);
            long rv = right.get(v) - 1;
            ll -= lv * lv;
            rr -= (rv + 1) * (rv + 1);
            lr -= lv * (rv + 1);
            llr -= lv * lv * (rv + 1);
            lrr -= lv * (rv + 1) * (rv + 1);
            long ln = i - lv;
            long rn = n - 1 - i - rv;
            long atLeastTwo = c2(i) * c2(n - 1 - i) - c2(ln) * c2(rn) - lv * ln * c2(rn) - c2(ln) * rv * rn;
            long pairsR = c2(rn) - (rr - rn) / 2;
            long pairsL = c2(ln) - (ll - ln) / 2;
            long fromLeft = lv * (pairsR * ln - rn * lr + lrr);
            long fromRight = rv * (pairsL * rn - ln * lr + llr);
            count = ((count + atLeastTwo % MOD + fromLeft % MOD + fromRight % MOD) % MOD + MOD) % MOD;
            left.put(v, lv + 1);
            right.put(v, rv);
            ll += (lv + 1) * (lv + 1);
            rr += rv * rv;
            lr += (lv + 1) * rv;
            llr += (lv + 1) * (lv + 1) * rv;
            lrr += (lv + 1) * rv * rv;
        }
        return (int) count;
    }
}
