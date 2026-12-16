import java.util.*;

class Solution {
    private void reverse(int[] a, int i, int j) {
        while (i < j) { int t = a[i]; a[i] = a[j]; a[j] = t; i++; j--; }
    }

    public int[] solve(int[] nums, int k) {
        int n = nums.length;
        if (n == 0) return nums;
        k %= n;
        reverse(nums, 0, k - 1);
        reverse(nums, k, n - 1);
        reverse(nums, 0, n - 1);
        return nums;
    }
}
