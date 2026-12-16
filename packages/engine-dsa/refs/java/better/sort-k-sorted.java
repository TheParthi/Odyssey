import java.util.*;

class Solution {
    public int[] solve(int[] nums, int k) {
        int[] a = nums.clone();
        for (int i = 1; i < a.length; i++) {
            int x = a[i], j = i - 1;
            while (j >= 0 && a[j] > x) {
                a[j + 1] = a[j];
                j--;
            }
            a[j + 1] = x;
        }
        return a;
    }
}
