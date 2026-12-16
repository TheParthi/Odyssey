import java.util.*;

class Solution {
    private int[] nums;

    private int end(int i) {
        int best = 1;
        for (int j = 0; j < i; j++) if (nums[j] < nums[i]) best = Math.max(best, end(j) + 1);
        return best;
    }

    public int solve(int[] nums) {
        this.nums = nums;
        int answer = 0;
        for (int i = 0; i < nums.length; i++) answer = Math.max(answer, end(i));
        return answer;
    }
}
