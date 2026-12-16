import java.util.*;

class Solution {
    int[] nums;
    String grow(int i, String text) {
        if (i == nums.length) return text;
        String next = i == 0 ? String.valueOf(nums[0]) : text + " " + nums[i];
        return grow(i + 1, next);
    }
    public String solve(int[] nums) {
        this.nums = nums;
        return grow(0, "");
    }
}
