import java.util.*;

class Solution {
    static long power(long base) {
        return power(base, 2);
    }
    static long power(long base, int e) {
        long result = 1;
        for (int k = 0; k < e; k++) result *= base;
        return result;
    }
    public int solve(int n, int exp) {
        if (exp == -1) return (int) power(n);
        return (int) power(n, exp);
    }
}
