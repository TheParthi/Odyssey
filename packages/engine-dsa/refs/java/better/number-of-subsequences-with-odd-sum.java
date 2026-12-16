import java.util.*;

class Solution {
    static final long MOD = 1000000007L;
    int[] a; long[] memo;
    long ways(int i, int parity) {
        if (i == a.length) return parity;
        int key = 2 * i + parity;
        if (memo[key] != -1) return memo[key];
        long skip = ways(i + 1, parity);
        long take = ways(i + 1, (parity + a[i]) % 2);
        return memo[key] = (skip + take) % MOD;
    }
    public int solve(int[] nums) { a = nums; memo = new long[2 * (nums.length + 1)]; Arrays.fill(memo, -1); return (int) ways(0, 0); }
}
