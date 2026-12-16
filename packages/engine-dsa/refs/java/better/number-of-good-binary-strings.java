import java.util.*;

class Solution {
    private static final long MOD = 1000000007L;
    private int minLength, maxLength, oneGroup, zeroGroup;
    private long[] memo;

    public int solve(int minLength, int maxLength, int oneGroup, int zeroGroup) {
        this.minLength = minLength;
        this.maxLength = maxLength;
        this.oneGroup = oneGroup;
        this.zeroGroup = zeroGroup;
        memo = new long[maxLength + 1];
        Arrays.fill(memo, -1);
        return (int) grow(0);
    }

    private long grow(int len) {
        if (memo[len] != -1) return memo[len];
        long count = len >= minLength ? 1 : 0;
        if (len + oneGroup <= maxLength) count = (count + grow(len + oneGroup)) % MOD;
        if (len + zeroGroup <= maxLength) count = (count + grow(len + zeroGroup)) % MOD;
        memo[len] = count;
        return count;
    }
}
