import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int n = nums.length;
        int[] copy = new int[n];
        for (int i = n - 1, k = 0; i >= 0; i--) copy[k++] = nums[i];
        for (int i = 0; i < n; i++) nums[i] = copy[i];
        return nums;
    }
}
