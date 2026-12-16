import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length;
        for (int i = 0; i < n; i++) {
            double left = 0;
            for (int a = 0; a < i; a++) left += nums[a];
            double prod = 1;
            for (int b = i + 1; b < n; b++) prod *= nums[b];
            if (left == prod) return i;
        }
        return -1;
    }
}
