import java.util.*;

class Solution {
    public int[] solve(int[] nums, int m) {
        int[] answer = new int[nums.length];
        for (int i = 0; i < nums.length; i++) {
            int best = 0;
            for (int j = 0; j < nums.length; j++) {
                int diff = 0;
                for (int b = 0; b < m; b++) if (((nums[i] >> b) & 1) != ((nums[j] >> b) & 1)) diff++;
                best = Math.max(best, diff);
            }
            answer[i] = best;
        }
        return answer;
    }
}
