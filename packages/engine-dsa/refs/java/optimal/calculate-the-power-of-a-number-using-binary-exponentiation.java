import java.util.*;

class Solution {
    public int solve(int x, int n) {
        final long MOD = 1000000007L;
        long result = 1, base = x % MOD;
        long e = n;
        while (e > 0) {
            if (e % 2 == 1) result = result * base % MOD;
            base = base * base % MOD;
            e /= 2;
        }
        return (int) result;
    }
}
