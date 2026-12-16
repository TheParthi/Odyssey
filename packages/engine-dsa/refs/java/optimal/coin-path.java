import java.util.*;

class Solution {
    public int[] solve(int[] coins, int maxJump) {
        int n = coins.length;
        long INF = Long.MAX_VALUE / 4;
        long[] dp = new long[n];
        int[] nxt = new int[n];
        Arrays.fill(dp, INF);
        Arrays.fill(nxt, -1);
        if (coins[n - 1] != -1) dp[n - 1] = coins[n - 1];
        for (int i = n - 2; i >= 0; i--) {
            if (coins[i] == -1) continue;
            for (int j = i + 1; j <= Math.min(n - 1, i + maxJump); j++)
                if (dp[j] < INF && dp[j] + coins[i] < dp[i]) { dp[i] = dp[j] + coins[i]; nxt[i] = j; }
        }
        if (dp[0] >= INF) return new int[0];
        List<Integer> path = new ArrayList<>();
        for (int i = 0; i != -1; i = nxt[i]) path.add(i + 1);
        int[] out = new int[path.size()];
        for (int t = 0; t < out.length; t++) out[t] = path.get(t);
        return out;
    }
}
