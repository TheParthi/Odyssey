import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int[] answer = new int[Math.max(0, nums.length - 1)];
        for (int i = 0; i + 1 < nums.length; i++) answer[i] = nums[i] | nums[i + 1];
        return answer;
    }
}
