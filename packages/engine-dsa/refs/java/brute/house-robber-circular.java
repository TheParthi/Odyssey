import java.util.*;

class Solution {
    private int[] money;

    private long best(int lo, int i) {
        if (i < lo) return 0;
        if (i == lo) return money[lo];
        return Math.max(money[i] + best(lo, i - 2), best(lo, i - 1));
    }

    public int solve(int[] money) {
        this.money = money;
        int n = money.length;
        if (n == 1) return money[0];
        return (int) Math.max(best(0, n - 2), best(1, n - 1));
    }
}
