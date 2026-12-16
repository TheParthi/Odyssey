import java.util.*;

class Solution {
    int[] a, memo;
    int gcd(int x, int y) { while (y != 0) { int r = x % y; x = y; y = r; } return x; }
    int best(int start) {
        if (start == a.length) return 0;
        if (memo[start] != -1) return memo[start];
        int fewest = a.length + 1, g = 0;
        for (int end = start; end < a.length; end++) {
            g = gcd(g, a[end]);
            if (g > 1) fewest = Math.min(fewest, 1 + best(end + 1));
        }
        return memo[start] = fewest;
    }
    public int solve(int[] nums) { a = nums; memo = new int[nums.length]; Arrays.fill(memo, -1); return best(0); }
}
