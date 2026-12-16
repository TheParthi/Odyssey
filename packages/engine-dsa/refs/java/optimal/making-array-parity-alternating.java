import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        long INF = Long.MAX_VALUE / 4;
        long ops = INF, range = INF;
        for (int start = 0; start < 2; start++) {
            long lo = INF, hi = -INF;
            long wrong = 0;
            for (int i = 0; i < nums.length; i++) {
                if (Math.abs(nums[i] % 2) == (i + start) % 2) {
                    lo = Math.min(lo, nums[i]);
                    hi = Math.max(hi, nums[i]);
                } else wrong++;
            }
            long low = lo, high = hi;
            boolean stuck = false;
            for (int i = 0; i < nums.length; i++) {
                if (Math.abs(nums[i] % 2) != (i + start) % 2) {
                    low = Math.min(low, (long) nums[i] + 1);
                    high = Math.max(high, (long) nums[i] - 1);
                    stuck = stuck || (nums[i] == lo && nums[i] == hi);
                }
            }
            long r = stuck && high == low ? 1 : high - low;
            if (wrong < ops) { ops = wrong; range = r; }
            else if (wrong == ops) range = Math.min(range, r);
        }
        return new int[] { (int) ops, (int) range };
    }
}
