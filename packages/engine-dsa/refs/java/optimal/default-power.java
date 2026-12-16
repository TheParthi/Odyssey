import java.util.*;

class Solution {
    private long power(long base) {
        return power(base, 2);
    }

    private long power(long base, int e) {
        long result = 1, b = base;
        int left = e;
        while (left > 0) {
            if (left % 2 == 1) result *= b;
            b *= b;
            left /= 2;
        }
        return result;
    }

    public int solve(int n, int exp) {
        if (exp == -1) return (int) power(n);
        return (int) power(n, exp);
    }
}
