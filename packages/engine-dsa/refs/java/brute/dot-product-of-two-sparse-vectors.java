import java.util.*;

class SparseVectorBrute {
    final int[] nums;

    SparseVectorBrute(int[] nums) {
        this.nums = nums;
    }

    int dotProduct(SparseVectorBrute vec) {
        int sum = 0;
        for (int i = 0; i < nums.length; i++) sum += nums[i] * vec.nums[i];
        return sum;
    }
}

class Solution {
    public int solve(int[] nums1, int[] nums2) {
        return new SparseVectorBrute(nums1).dotProduct(new SparseVectorBrute(nums2));
    }
}
