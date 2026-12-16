import java.util.*;

class Solution {
    private int[] a;

    public int[] solve(int[] nums) {
        a = nums.clone();
        pass(a.length - 1);
        return a;
    }

    private void pass(int end) {
        boolean swapped = false;
        for (int k = 0; k < end; k++) {
            if (a[k] > a[k + 1]) {
                int t = a[k]; a[k] = a[k + 1]; a[k + 1] = t;
                swapped = true;
            }
        }
        if (swapped && end > 1) pass(end - 1);
    }
}
