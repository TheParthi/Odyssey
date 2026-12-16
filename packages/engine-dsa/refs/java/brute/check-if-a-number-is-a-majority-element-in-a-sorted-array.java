import java.util.*;

class Solution {
    public boolean solve(int[] nums, int target) {
        int count = 0;
        for (int i = 0; i < nums.length; i++) {
            if (nums[i] == target) {
                count++;
            }
        }
        return count * 2 > nums.length;
    }
}
