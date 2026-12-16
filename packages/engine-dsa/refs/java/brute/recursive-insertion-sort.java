import java.util.*;

class Solution {
    private void insert(int[] a, int i) {
        if (i >= a.length) return;
        for (int j = i; j > 0 && a[j - 1] > a[j]; j--) {
            int t = a[j];
            a[j] = a[j - 1];
            a[j - 1] = t;
        }
        insert(a, i + 1);
    }

    public int[] solve(int[] nums) {
        int[] a = nums.clone();
        insert(a, 1);
        return a;
    }
}
