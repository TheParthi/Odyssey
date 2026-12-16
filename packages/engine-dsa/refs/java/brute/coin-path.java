import java.util.*;

class Solution {
    int[] coins; int maxJump, n; long best = Long.MAX_VALUE; List<Integer> bestPath = new ArrayList<>(); List<Integer> path = new ArrayList<>();
    void walk(int i, long cost) {
        path.add(i + 1);
        if (i == n - 1 && cost < best) { best = cost; bestPath = new ArrayList<>(path); }
        for (int j = i + 1; j <= Math.min(n - 1, i + maxJump); j++) if (coins[j] != -1) walk(j, cost + coins[j]);
        path.remove(path.size() - 1);
    }
    public int[] solve(int[] coins, int maxJump) {
        this.coins = coins; this.maxJump = maxJump; n = coins.length;
        walk(0, coins[0]);
        int[] out = new int[bestPath.size()];
        for (int t = 0; t < out.length; t++) out[t] = bestPath.get(t);
        return out;
    }
}
