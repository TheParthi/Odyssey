import java.util.*;

class Solution {
    private long power(long base, int e) {
        if (e == 0) return 1;
        long half = power(base, e / 2);
        long square = half * half;
        return e % 2 == 1 ? square * base : square;
    }

    public int solve(int base, int exponent) {
        return (int) power(base, exponent);
    }
}
