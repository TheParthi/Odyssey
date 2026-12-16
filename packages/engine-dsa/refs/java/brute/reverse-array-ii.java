import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int[] copy = new int[nums.length];
        for (int i = nums.length - 1, k = 0; i >= 0; i--) copy[k++] = nums[i];
        for (int i = 0; i < nums.length; i++) nums[i] = copy[i];
        return nums;
    }
}
