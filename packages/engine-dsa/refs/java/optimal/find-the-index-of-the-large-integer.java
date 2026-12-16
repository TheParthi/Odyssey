import java.util.*;

class Solution {
    private int[] arr;

    private int compareSub(int l, int r, int x, int y) {
        long left = 0, right = 0;
        for (int k = l; k <= r; k++) left += arr[k];
        for (int k = x; k <= y; k++) right += arr[k];
        return Long.compare(left, right);
    }

    public int solve(int[] arr) {
        this.arr = arr;
        int lo = 0, hi = arr.length - 1;
        while (lo < hi) {
            int half = (hi - lo + 1) / 2;
            int cmp = compareSub(lo, lo + half - 1, hi - half + 1, hi);
            if (cmp == 0) return lo + half;
            if (cmp > 0) hi = lo + half - 1; else lo = hi - half + 1;
        }
        return lo;
    }
}
