import java.util.*;

class Solution {
    public int solve(long dividend, int divisor) {
        if (dividend == -2147483648L && divisor == -1) return 2147483647;
        boolean negative = (dividend < 0) != (divisor < 0);
        long n = Math.abs(dividend), d = Math.abs((long) divisor), q = 0;
        while (n >= d) {
            n -= d;
            q++;
        }
        return (int) (negative ? -q : q);
    }
}
