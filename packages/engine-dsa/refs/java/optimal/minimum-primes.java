import java.util.*;

class Solution {
    public int solve(int n, int m) {
        List<Integer> primes = new ArrayList<>();
        for (int x = 2; primes.size() < m; x++) {
            boolean isPrime = true;
            for (int d = 2; d * d <= x; d++) {
                if (x % d == 0) {
                    isPrime = false;
                    break;
                }
            }
            if (isPrime) primes.add(x);
        }
        int INF = Integer.MAX_VALUE;
        int[] dp = new int[n + 1];
        Arrays.fill(dp, INF);
        dp[0] = 0;
        for (int a = 1; a <= n; a++)
            for (int p : primes)
                if (p <= a && dp[a - p] != INF && dp[a - p] + 1 < dp[a]) dp[a] = dp[a - p] + 1;
        return dp[n] == INF ? -1 : dp[n];
    }
}
