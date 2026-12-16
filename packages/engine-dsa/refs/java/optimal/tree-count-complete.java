import java.util.*;

class Solution {
    private int n;

    private int count(long i) {
        if (i >= n) return 0;
        int lh = 0;
        for (long j = i; j < n; j = 2 * j + 1) lh++;
        int rh = 0;
        for (long j = i; j < n; j = 2 * j + 2) rh++;
        if (lh == rh) return (1 << lh) - 1;
        return 1 + count(2 * i + 1) + count(2 * i + 2);
    }

    public int solve(int[] tree) {
        n = tree.length;
        return count(0);
    }
}
