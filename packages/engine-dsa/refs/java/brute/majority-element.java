import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int n = nums.length, answer = nums[0];
        for (int i = 0; i < n; i++) {
            int count = 0;
            for (int j = 0; j < n; j++) if (nums[j] == nums[i]) count++;
            if (count * 2 > n) { answer = nums[i]; break; }
        }
        return answer;
    }
}
