import java.util.*;

class Solution {
    private String s;
    private int[] memo;

    private boolean isPal(int a, int b) {
        String t = s.substring(a, b + 1);
        return t.equals(new StringBuilder(t).reverse().toString());
    }

    private int f(int i) {
        int n = s.length();
        if (i == n) return 0;
        if (memo[i] != -1) return memo[i];
        int best = Integer.MAX_VALUE;
        for (int j = i; j < n; j++) if (isPal(i, j)) best = Math.min(best, 1 + f(j + 1));
        return memo[i] = best;
    }

    public int solve(String s) {
        this.s = s;
        memo = new int[s.length()];
        Arrays.fill(memo, -1);
        return f(0) - 1;
    }
}
