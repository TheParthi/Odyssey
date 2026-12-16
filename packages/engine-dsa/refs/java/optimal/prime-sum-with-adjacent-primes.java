import java.util.*;

class Solution {
    public boolean solve(int n, int k) {
        boolean[] isPrime = new boolean[Math.max(n + 1, 2)];
        Arrays.fill(isPrime, true);
        isPrime[0] = false;
        isPrime[1] = false;
        for (int p = 2; (long) p * p <= n; p++)
            if (isPrime[p]) for (int m = p * p; m <= n; m += p) isPrime[m] = false;
        int count = 0, prev = 2;
        for (int q = 3; q <= n; q++) {
            if (isPrime[q]) {
                int s = prev + q + 1;
                if (s > n) break;
                if (isPrime[s]) count++;
                prev = q;
            }
        }
        return count >= k;
    }
}
