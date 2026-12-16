import java.util.*;

class Solution {
    public boolean solve(int[] nums) {
        int[] a = nums.clone();
        Arrays.sort(a);
        for (int i = 1; i < a.length; i++) {
            if ((long) a[i] != (long) a[i - 1] + 1) {
                return false;
            }
        }
        return true;
    }
}
