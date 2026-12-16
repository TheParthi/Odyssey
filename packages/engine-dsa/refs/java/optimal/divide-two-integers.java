import java.util.*;

class Solution {
    public int solve(long dividend, int divisor) {
        if (dividend == -2147483648L && divisor == -1) return 2147483647;
        boolean negative = (dividend < 0) != (divisor < 0);
        long n = Math.abs(dividend);
        long d = Math.abs((long) divisor);
        long q = 0;
        while (n >= d) {
            long chunk = d, count = 1;
            while (chunk + chunk <= n) {
                chunk += chunk;
                count += count;
            }
            n -= chunk;
            q += count;
        }
        return (int) (negative ? -q : q);
    }
}