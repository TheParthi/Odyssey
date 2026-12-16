import java.util.*;

class Solution {
    private static final int INF = Integer.MAX_VALUE;
    private int[] primes;
    private Integer[] memo;

    public int solve(int n, int m) {
        List<Integer> list = new ArrayList<>();
        for (int x = 2; list.size() < m; x++) {
            boolean isPrime = true;
            for (int d = 2; d * d <= x; d++) if (x % d == 0) isPrime = false;
            if (isPrime) list.add(x);
        }
        primes = new int[list.size()];
        for (int i = 0; i < primes.length; i++) primes[i] = list.get(i);
        memo = new Integer[n + 1];
        int ans = fewest(n);
        return ans == INF ? -1 : ans;
    }

    private int fewest(int rest) {
        if (rest == 0) return 0;
        if (memo[rest] != null) return memo[rest];
        int best = INF;
        for (int p : primes) {
            if (p <= rest) {
                int sub = fewest(rest - p);
                if (sub != INF) best = Math.min(best, 1 + sub);
            }
        }
        memo[rest] = best;
        return best;
    }
}
