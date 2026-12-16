import java.util.*;

class Solution {
    private int n, k;

    public int solve(int n, int k) {
        this.n = n;
        this.k = k;
        return (int) paint(0, -1, -2);
    }

    private long paint(int i, int a, int b) {
        if (i == n) return 1;
        long ways = 0;
        for (int c = 0; c < k; c++)
            if (c != a || c != b) ways += paint(i + 1, b, c);
        return ways;
    }
}
