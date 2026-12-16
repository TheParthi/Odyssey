import java.util.*;

class Solution {
    private int[] arr;
    private int k;

    private int f(int i) {
        int n = arr.length;
        if (i == n) return 0;
        int best = 0, big = 0;
        for (int j = i; j < Math.min(n, i + k); j++) {
            big = Math.max(big, arr[j]);
            best = Math.max(best, big * (j - i + 1) + f(j + 1));
        }
        return best;
    }

    public int solve(int[] arr, int k) {
        this.arr = arr;
        this.k = k;
        return f(0);
    }
}
