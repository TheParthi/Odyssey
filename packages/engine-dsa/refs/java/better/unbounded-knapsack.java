import java.util.*;

class Solution {
    private int[] wt, val;
    private int[][] memo;

    private int f(int i, int rem) {
        if (i == 0) return (rem / wt[0]) * val[0];
        if (memo[i][rem] != -1) return memo[i][rem];
        int r = f(i - 1, rem);
        if (wt[i] <= rem) r = Math.max(r, val[i] + f(i, rem - wt[i]));
        return memo[i][rem] = r;
    }

    public int solve(int[] wt, int[] val, int W) {
        this.wt = wt;
        this.val = val;
        int cap = W;
        memo = new int[wt.length][cap + 1];
        for (int[] row : memo) Arrays.fill(row, -1);
        return (int) f(wt.length - 1, cap);
    }
}
