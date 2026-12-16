import java.util.*;

class Solution {
    private String e;
    private long[][][] memo;

    private long[] f(int i, int j) {
        if (i == j) return e.charAt(i) == 'T' ? new long[] {1, 0} : new long[] {0, 1};
        if (memo[i][j] != null) return memo[i][j];
        long yes = 0, all = 0;
        for (int k = i + 1; k < j; k += 2) {
            long[] l = f(i, k - 1), r = f(k + 1, j);
            long lt = l[0], lf = l[1], rt = r[0], rf = r[1];
            char op = e.charAt(k);
            yes += op == '&' ? lt * rt : op == '|' ? lt * rt + lt * rf + lf * rt : lt * rf + lf * rt;
            all += (lt + lf) * (rt + rf);
        }
        return memo[i][j] = new long[] {yes, all - yes};
    }

    public int solve(String expr) {
        e = expr;
        memo = new long[expr.length()][expr.length()][];
        return (int) f(0, expr.length() - 1)[0];
    }
}
