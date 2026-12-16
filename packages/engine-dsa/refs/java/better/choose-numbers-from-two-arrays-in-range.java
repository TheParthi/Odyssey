import java.util.*;

class Solution {
    static final long MOD = 1000000007L;
    int[] a, b; Map<Long, Long> memo = new HashMap<>();
    long ways(int i, int diff) {
        if (i == a.length) return 0;
        long key = (long) i * 10000000L + (diff + 5000000);
        Long got = memo.get(key);
        if (got != null) return got;
        long total = 0;
        int[] ds = {a[i], -b[i]};
        for (int d : ds) {
            if (diff + d == 0) total = (total + 1) % MOD;
            total = (total + ways(i + 1, diff + d)) % MOD;
        }
        memo.put(key, total);
        return total;
    }
    public int solve(int[] nums1, int[] nums2) {
        a = nums1; b = nums2;
        long count = 0;
        for (int l = 0; l < a.length; l++) count = (count + ways(l, 0)) % MOD;
        return (int) count;
    }
}
