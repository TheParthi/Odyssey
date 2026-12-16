import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int left = 0, right = nums.length - 1;
        while (left < right) {
            int t = nums[left]; nums[left] = nums[right]; nums[right] = t;
            left++;
            right--;
        }
        return nums;
    }
}
