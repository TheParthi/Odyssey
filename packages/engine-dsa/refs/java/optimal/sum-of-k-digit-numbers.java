import java.util.*;

class Solution {
    static final long M = 1000000007L;

    long power(long base, long exp) {
        long result = 1, b = base % M;
        while (exp > 0) {
            if ((exp & 1) == 1) result = result * b % M;
            b = b * b % M;
            exp >>= 1;
        }
        return result;
    }

    public int solve(int l, int r, int k) {
        long m = r - l + 1;
        long digitSum = ((long) (l + r) * m / 2) % M;
        long ways = power(m, k - 1);
        long ones = (power(10, k) - 1 + M) % M * 111111112L % M;
        return (int) (digitSum * ways % M * ones % M);
    }
}
