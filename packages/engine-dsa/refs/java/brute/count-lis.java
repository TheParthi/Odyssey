import java.util.*;

class Solution {
    private int[] nums;
    private int bestLen = 0;
    private long count = 0;

    private void pick(int i, long last, int len) {
        if (i == nums.length) {
            if (len > bestLen) {
                bestLen = len;
                count = 0;
            }
            if (len == bestLen) count++;
            return;
        }
        if (nums[i] > last) pick(i + 1, nums[i], len + 1);
        pick(i + 1, last, len);
    }

    public int solve(int[] nums) {
        this.nums = nums;
        pick(0, Long.MIN_VALUE, 0);
        return (int) count;
    }
}
