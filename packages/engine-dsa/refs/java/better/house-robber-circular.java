import java.util.*;

class Solution {
    private int[] money;
    private long[] memo;
    private int lo;

    private long best(int i) {
        if (i < lo) return 0;
        if (i == lo) return money[lo];
        if (memo[i] != -1) return memo[i];
        memo[i] = Math.max(money[i] + best(i - 2), best(i - 1));
        return memo[i];
    }

    private long line(int lo, int hi) {
        this.lo = lo;
        memo = new long[money.length];
        Arrays.fill(memo, -1);
        return best(hi);
    }

    public int solve(int[] money) {
        this.money = money;
        int n = money.length;
        if (n == 1) return money[0];
        return (int) Math.max(line(0, n - 2), line(1, n - 1));
    }
}
