import java.util.*;

class Solution {
    public String solve(int[] nums) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < nums.length; i++) { if (i > 0) sb.append(' '); sb.append(nums[i]); }
        return sb.toString();
    }
}
