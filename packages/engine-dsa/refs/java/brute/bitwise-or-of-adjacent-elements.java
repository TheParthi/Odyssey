import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int[] answer = new int[Math.max(0, nums.length - 1)];
        for (int i = 0; i + 1 < nums.length; i++) {
            int value = 0;
            for (int b = 0; b < 7; b++)
                if (((nums[i] >> b) & 1) == 1 || ((nums[i + 1] >> b) & 1) == 1) value += 1 << b;
            answer[i] = value;
        }
        return answer;
    }
}
