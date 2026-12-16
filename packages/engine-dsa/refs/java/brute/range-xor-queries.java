import java.util.*;

class Solution {
    public int[] solve(int[] nums, int[][] queries) {
        int[] answer = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            int acc = 0;
            for (int i = queries[q][0] - 1; i <= queries[q][1] - 1; i++) acc ^= nums[i];
            answer[q] = acc;
        }
        return answer;
    }
}
