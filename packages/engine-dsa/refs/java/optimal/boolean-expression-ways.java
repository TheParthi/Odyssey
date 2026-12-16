import java.util.*;

class Solution {
    public int solve(String expr) {
        int n = expr.length();
        long[][] T = new long[n][n];
        long[][] F = new long[n][n];
        for (int i = n - 1; i >= 0; i -= 2) {
            T[i][i] = expr.charAt(i) == 'T' ? 1 : 0;
            F[i][i] = expr.charAt(i) == 'F' ? 1 : 0;
            for (int j = i + 2; j < n; j += 2) {
                for (int k = i + 1; k < j; k += 2) {
                    long lt = T[i][k - 1], lf = F[i][k - 1], rt = T[k + 1][j], rf = F[k + 1][j];
                    char op = expr.charAt(k);
                    long yes = op == '&' ? lt * rt : op == '|' ? lt * rt + lt * rf + lf * rt : lt * rf + lf * rt;
                    T[i][j] += yes;
                    F[i][j] += (lt + lf) * (rt + rf) - yes;
                }
            }
        }
        return (int) T[0][n - 1];
    }
}
