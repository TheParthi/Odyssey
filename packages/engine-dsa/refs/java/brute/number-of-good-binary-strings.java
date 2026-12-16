import java.util.*;

class Solution {
    private static final long MOD = 1000000007L;
    private int minLength, maxLength, oneGroup, zeroGroup;

    public int solve(int minLength, int maxLength, int oneGroup, int zeroGroup) {
        this.minLength = minLength;
        this.maxLength = maxLength;
        this.oneGroup = oneGroup;
        this.zeroGroup = zeroGroup;
        return (int) grow(0);
    }

    private long grow(int len) {
        long count = len >= minLength ? 1 : 0;
        if (len + oneGroup <= maxLength) count = (count + grow(len + oneGroup)) % MOD;
        if (len + zeroGroup <= maxLength) count = (count + grow(len + zeroGroup)) % MOD;
        return count;
    }
}
