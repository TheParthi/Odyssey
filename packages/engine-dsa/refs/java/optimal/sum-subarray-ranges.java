import java.util.*;

class Solution {
    static long sumOf(int[] nums, boolean max) {
        int n = nums.length;
        int[] left = new int[n], stack = new int[n];
        int top = 0;
        for (int i = 0; i < n; i++) {
            while (top > 0 && beats(nums[i], nums[stack[top - 1]], max)) top--;
            left[i] = top > 0 ? i - stack[top - 1] : i + 1;
            stack[top++] = i;
        }
        top = 0;
        long sum = 0;
        for (int i = n - 1; i >= 0; i--) {
            while (top > 0 && !beats(nums[stack[top - 1]], nums[i], max)) top--;
            int right = top > 0 ? stack[top - 1] - i : n - i;
            sum += (long) nums[i] * left[i] * right;
            stack[top++] = i;
        }
        return sum;
    }

    static boolean beats(int a, int b, boolean max) {
        return max ? a > b : a < b;
    }

    public int solve(int[] nums) {
        return (int) (sumOf(nums, true) - sumOf(nums, false));
    }
}
