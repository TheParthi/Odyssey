import java.util.*;

class Solution {
    static final long INF = Long.MAX_VALUE / 4;
    int[] coins, nxt; int maxJump, n; Long[] memo;
    long cheapest(int i) {
        if (i == n - 1) return coins[i];
        if (memo[i] != null) return memo[i];
        long best = INF;
        for (int j = i + 1; j <= Math.min(n - 1, i + maxJump); j++) {
            if (coins[j] != -1) {
                long rest = cheapest(j);
                if (rest < best) { best = rest; nxt[i] = j; }
            }
        }
        memo[i] = best >= INF ? INF : best + coins[i];
        return memo[i];
    }
    public int[] solve(int[] coins, int maxJump) {
        this.coins = coins; this.maxJump = maxJump; n = coins.length;
        memo = new Long[n]; nxt = new int[n]; Arrays.fill(nxt, -1);
        long total = cheapest(0);
        if (total >= INF) return new int[0];
        List<Integer> path = new ArrayList<>();
        for (int i = 0; i != -1; i = nxt[i]) path.add(i + 1);
        int[] out = new int[path.size()];
        for (int t = 0; t < out.length; t++) out[t] = path.get(t);
        return out;
    }
}
