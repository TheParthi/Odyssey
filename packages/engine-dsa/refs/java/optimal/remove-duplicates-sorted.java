import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        if (nums.length == 0) return nums;
        int k = 1;
        for (int i = 1; i < nums.length; i++)
            if (nums[i] != nums[k - 1]) nums[k++] = nums[i];
        return Arrays.copyOf(nums, k);
    }
}
