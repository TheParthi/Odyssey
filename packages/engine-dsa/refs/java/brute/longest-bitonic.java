import java.util.*;

class Solution {
    private int[] arr;

    private int best(int i, long last, boolean down) {
        if (i == arr.length) return 0;
        int skip = best(i + 1, last, down);
        int up = !down && arr[i] > last ? 1 + best(i + 1, arr[i], false) : 0;
        int fall = arr[i] < last ? 1 + best(i + 1, arr[i], true) : 0;
        return Math.max(skip, Math.max(up, fall));
    }

    public int solve(int[] arr) {
        this.arr = arr;
        return best(0, Long.MIN_VALUE, false);
    }
}
