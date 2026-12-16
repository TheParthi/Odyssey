import java.util.*;

class Solution {
    public int solve(int[] nums) {
        if (nums.length == 0) return 0;
        int i = 0, j = nums.length - 1;
        long left = nums[i], right = nums[j];
        int ops = 0;
        while (i < j) {
            if (left < right) {
                left += nums[++i];
                ops++;
            } else if (left > right) {
                right += nums[--j];
                ops++;
            } else {
                i++;
                j--;
                left = nums[i];
                right = nums[j];
            }
        }
        return ops;
    }
}
