import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int[] a = nums.clone();
        Arrays.sort(a);
        int n = a.length;
        long top = (long) a[n - 1] * a[n - 2] * a[n - 3];
        long mixed = (long) a[0] * a[1] * a[n - 1];
        return (int) Math.max(top, mixed);
    }
}
