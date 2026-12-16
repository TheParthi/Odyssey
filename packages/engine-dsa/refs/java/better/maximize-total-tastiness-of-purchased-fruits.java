import java.util.*;

class Solution {
    private int[] price, tastiness;
    private int[][][] memo;

    public int solve(int[] price, int[] tastiness, int maxAmount, int maxCoupons) {
        this.price = price;
        this.tastiness = tastiness;
        memo = new int[price.length][maxAmount + 1][maxCoupons + 1];
        for (int[][] a : memo) for (int[] b : a) Arrays.fill(b, -1);
        return pick(0, maxAmount, maxCoupons);
    }

    private int pick(int i, int money, int coupons) {
        if (i == price.length) return 0;
        if (memo[i][money][coupons] != -1) return memo[i][money][coupons];
        int best = pick(i + 1, money, coupons);
        if (price[i] <= money) best = Math.max(best, tastiness[i] + pick(i + 1, money - price[i], coupons));
        int half = price[i] / 2;
        if (coupons > 0 && half <= money) best = Math.max(best, tastiness[i] + pick(i + 1, money - half, coupons - 1));
        memo[i][money][coupons] = best;
        return best;
    }
}
