import java.util.*;

class Solution {
    public int solve(int[] nums) {
        long[] a = new long[nums.length];
        for (int i = 0; i < nums.length; i++) a[i] = nums[i];
        int ops = 0;
        for (int j = a.length - 2; j >= 0; j--) {
            if (a[j] != a[j + 1]) {
                long add = a[j + 1] - a[j];
                for (int p = 0; p <= j; p++) a[p] += add;
                ops++;
            }
        }
        return ops;
    }
}
