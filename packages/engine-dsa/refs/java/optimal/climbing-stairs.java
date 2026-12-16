import java.util.*;

class Solution {
    public int solve(int n) {
        int[] ways = new int[Math.max(n + 1, 2)];
        ways[0] = 1;
        ways[1] = 1;
        for (int i = 2; i <= n; i++) ways[i] = ways[i - 1] + ways[i - 2];
        return ways[n];
    }
}
