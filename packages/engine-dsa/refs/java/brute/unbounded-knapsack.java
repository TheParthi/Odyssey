import java.util.*;

class Solution {
    private int[] wt, val;

    private int f(int i, int rem) {
        if (i == 0) return (rem / wt[0]) * val[0];
        int r = f(i - 1, rem);
        if (wt[i] <= rem) r = Math.max(r, val[i] + f(i, rem - wt[i]));
        return r;
    }

    public int solve(int[] wt, int[] val, int W) {
        this.wt = wt;
        this.val = val;
        return (int) f(wt.length - 1, W);
    }
}
