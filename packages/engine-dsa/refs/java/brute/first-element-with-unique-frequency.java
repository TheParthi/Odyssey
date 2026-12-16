import java.util.*;

class Solution {
    private int count(int[] nums, int v) {
        int c = 0;
        for (int x : nums) {
            if (x == v) c++;
        }
        return c;
    }

    public int solve(int[] nums) {
        for (int i = 0; i < nums.length; i++) {
            int f = count(nums, nums[i]);
            boolean unique = true;
            for (int j = 0; j < nums.length; j++) {
                int g = count(nums, nums[j]);
                if (nums[j] != nums[i] && g == f) unique = false;
            }
            if (unique) return nums[i];
        }
        return -1;
    }
}
