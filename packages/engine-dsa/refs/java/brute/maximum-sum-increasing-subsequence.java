import java.util.*;

class Solution {
    private int[] arr;

    public int solve(int[] arr) {
        this.arr = arr;
        return (int) go(0, -1);
    }

    private long go(int i, int prev) {
        if (i == arr.length) return 0;
        long best = go(i + 1, prev);
        if (prev == -1 || arr[prev] < arr[i]) best = Math.max(best, arr[i] + go(i + 1, i));
        return best;
    }
}
