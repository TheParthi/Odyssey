import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        Map<Integer, Integer> freq = new HashMap<>();
        int lo = nums[0], hi = nums[0];
        for (int x : nums) { freq.merge(x, 1, Integer::sum); lo = Math.min(lo, x); hi = Math.max(hi, x); }
        long n = nums.length;
        if (lo == hi) return new int[] { 0, (int) (n * (n - 1) / 2) };
        return new int[] { hi - lo, (int) ((long) freq.get(lo) * freq.get(hi)) };
    }
}
