import java.util.*;

class Solution {
    private int n;
    private int[] coins;
    private Set<Integer> sums;

    public int[] solve(int n, int[] coins) {
        this.n = n;
        this.coins = coins;
        sums = new TreeSet<>();
        pick(0, 0);
        int[] out = new int[sums.size()];
        int i = 0;
        for (int s : sums) out[i++] = s;
        return out;
    }

    private void pick(int i, int total) {
        if (i == n) {
            if (total > 0) sums.add(total);
            return;
        }
        pick(i + 1, total + coins[i]);
        pick(i + 1, total);
    }
}
