import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        Integer[] a = new Integer[nums.length];
        for (int i = 0; i < nums.length; i++) a[i] = nums[i];
        Arrays.sort(a, (x, y) -> x % k != y % k ? Integer.compare(x % k, y % k) : Integer.compare(x, y));
        long total = 1, inc = 0, exc = 1;
        for (int i = 0; i < a.length; i++) {
            if (i > 0 && a[i] - a[i - 1] == k) {
                long both = inc + exc;
                inc = exc;
                exc = both;
            } else {
                total *= inc + exc;
                inc = 1;
                exc = 1;
            }
        }
        return (int) (total * (inc + exc));
    }
}
