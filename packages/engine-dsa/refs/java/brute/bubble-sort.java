import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int[] a = nums.clone();
        for (int pass = 0; pass < a.length - 1; pass++)
            for (int k = 0; k < a.length - 1; k++)
                if (a[k] > a[k + 1]) {
                    int t = a[k];
                    a[k] = a[k + 1];
                    a[k + 1] = t;
                }
        return a;
    }
}
