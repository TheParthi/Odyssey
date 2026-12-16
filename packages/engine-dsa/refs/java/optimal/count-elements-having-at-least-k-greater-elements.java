import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        if (k == 0) return nums.length;
        int[] a = nums.clone();
        Arrays.sort(a);
        int limit = a[a.length - k];
        int count = 0;
        while (count < a.length && a[count] < limit) count++;
        return count;
    }
}
