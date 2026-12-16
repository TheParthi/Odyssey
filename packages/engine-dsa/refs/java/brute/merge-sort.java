import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        if (nums.length <= 1) return nums.clone();
        int mid = nums.length / 2;
        int[] left = solve(Arrays.copyOfRange(nums, 0, mid));
        int[] right = solve(Arrays.copyOfRange(nums, mid, nums.length));
        int[] out = new int[nums.length];
        int i = 0, j = 0, k = 0;
        while (i < left.length && j < right.length) out[k++] = left[i] <= right[j] ? left[i++] : right[j++];
        while (i < left.length) out[k++] = left[i++];
        while (j < right.length) out[k++] = right[j++];
        return out;
    }
}
