import java.util.*;

class Solution {
    public int[] solve(int[] nums, int[][] queries) {
        int n = nums.length;
        int[] ans = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            int time = queries[q][0], index = queries[q][1];
            List<Integer> arr = new ArrayList<>();
            for (int x : nums) arr.add(x);
            boolean shrinking = true;
            for (int minute = 1; minute <= time; minute++) {
                if (shrinking) {
                    if (!arr.isEmpty()) arr.remove(0);
                } else arr.add(nums[arr.size()]);
                if (arr.isEmpty()) shrinking = false;
                else if (arr.size() == n) shrinking = true;
            }
            ans[q] = index < arr.size() ? arr.get(index) : -1;
        }
        return ans;
    }
}
