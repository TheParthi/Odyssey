import java.util.*;

class Solution {
    public int[] solve(int[] nums, int[][] queries) {
        int[] px = new int[nums.length + 1];
        for (int i = 0; i < nums.length; i++) px[i + 1] = px[i] ^ nums[i];
        int[] ans = new int[queries.length];
        for (int q = 0; q < queries.length; q++) ans[q] = px[queries[q][1]] ^ px[queries[q][0] - 1];
        return ans;
    }
}
