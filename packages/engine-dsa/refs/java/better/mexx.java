import java.util.*;

class Solution {
    int n; int[] a; int[] memo;
    int best(int i) {
        if (i == n) return 0;
        if (memo[i] != -1) return memo[i];
        int top = 0, mex = 0;
        boolean[] seen = new boolean[n + 2];
        for (int j = i; j < n; j++) {
            if (a[j] < n + 2) seen[a[j]] = true;
            while (seen[mex]) mex++;
            top = Math.max(top, mex + best(j + 1));
        }
        return memo[i] = top;
    }
    public int solve(int[] nums) { a = nums; n = nums.length; memo = new int[n + 1]; Arrays.fill(memo, -1); return best(0); }
}
