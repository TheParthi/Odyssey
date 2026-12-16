import java.util.*;

class Solution {
    private int[] price;
    private int[][] memo;

    private int f(int i, int rem) {
        if (i == 0) return rem * price[0];
        if (memo[i][rem] != -1) return memo[i][rem];
        int r = f(i - 1, rem);
        if ((i + 1) <= rem) r = Math.max(r, price[i] + f(i, rem - (i + 1)));
        return memo[i][rem] = r;
    }

    public int solve(int[] price) {
        this.price = price;
        int cap = price.length;
        memo = new int[price.length][cap + 1];
        for (int[] row : memo) Arrays.fill(row, -1);
        return (int) f(price.length - 1, cap);
    }
}
