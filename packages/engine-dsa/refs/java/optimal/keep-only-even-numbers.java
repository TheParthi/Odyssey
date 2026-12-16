import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int write = 0;
        for (int read = 0; read < nums.length; read++) {
            if (nums[read] % 2 == 0) nums[write++] = nums[read];
        }
        return Arrays.copyOf(nums, write);
    }
}
