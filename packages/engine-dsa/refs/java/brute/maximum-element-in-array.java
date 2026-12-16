import java.util.*;

class Solution {
    public int solve(int[] nums) {
        int answer = nums[0];
        for (int i = 0; i < nums.length; i++) {
            boolean beaten = false;
            for (int j = 0; j < nums.length; j++) {
                if (nums[j] > nums[i]) beaten = true;
            }
            if (!beaten) answer = nums[i];
        }
        return answer;
    }
}
