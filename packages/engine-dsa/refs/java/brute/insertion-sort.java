import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int[] a = nums.clone();
        for (int i = 1; i < a.length; i++)
            for (int j = i; j > 0 && a[j - 1] > a[j]; j--) {
                int t = a[j - 1]; a[j - 1] = a[j]; a[j] = t;
            }
        return a;
    }
}
