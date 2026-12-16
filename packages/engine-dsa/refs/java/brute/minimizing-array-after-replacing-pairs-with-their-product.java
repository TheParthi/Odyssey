import java.util.*;

class Solution {
    private int k;

    public int solve(int[] nums, int k) {
        this.k = k;
        long[] arr = new long[nums.length];
        for (int i = 0; i < nums.length; i++) arr[i] = nums[i];
        return shrink(arr);
    }

    private int shrink(long[] arr) {
        int best = arr.length;
        for (int i = 0; i + 1 < arr.length; i++) {
            if (arr[i] * arr[i + 1] <= k) {
                long[] next = new long[arr.length - 1];
                for (int j = 0; j < i; j++) next[j] = arr[j];
                next[i] = arr[i] * arr[i + 1];
                for (int j = i + 2; j < arr.length; j++) next[j - 1] = arr[j];
                best = Math.min(best, shrink(next));
            }
        }
        return best;
    }
}
