import java.util.*;

class Solution {
    int[] a, memo; int INF;
    int gcd(int x, int y) { while (y != 0) { int r = x % y; x = y; y = r; } return x; }
    int best(int start) {
        if (start == a.length) return 0;
        if (memo[start] != -1) return memo[start];
        int fewest = INF;
        for (int end = start; end < a.length; end++)
            if (gcd(a[start], a[end]) > 1) fewest = Math.min(fewest, 1 + best(end + 1));
        return memo[start] = fewest;
    }
    public int solve(int[] nums) {
        a = nums; INF = nums.length + 1; memo = new int[nums.length]; Arrays.fill(memo, -1);
        int r = best(0); return r >= INF ? -1 : r;
    }
}
