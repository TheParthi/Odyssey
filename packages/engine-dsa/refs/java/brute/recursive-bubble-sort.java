import java.util.*;

class Solution {
    private void pass(int[] a, int end) {
        if (end <= 0) return;
        for (int k = 0; k < end; k++)
            if (a[k] > a[k + 1]) {
                int t = a[k];
                a[k] = a[k + 1];
                a[k + 1] = t;
            }
        pass(a, end - 1);
    }

    public int[] solve(int[] nums) {
        int[] a = nums.clone();
        pass(a, a.length - 1);
        return a;
    }
}
