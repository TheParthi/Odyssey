import java.util.*;

class Solution {
    public int[] solve(int[] nums, int k) {
        int n = nums.length;
        if (n == 0) return nums;
        k %= n;
        int[] temp = Arrays.copyOf(nums, k);
        for (int i = k; i < n; i++) nums[i - k] = nums[i];
        for (int j = 0; j < k; j++) nums[n - k + j] = temp[j];
        return nums;
    }
}
