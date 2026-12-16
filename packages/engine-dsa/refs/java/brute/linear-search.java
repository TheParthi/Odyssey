import java.util.*;

class Solution {
    public int solve(int[] nums, int target) {
        List<Integer> hits = new ArrayList<>();
        for (int i = 0; i < nums.length; i++) if (nums[i] == target) hits.add(i);
        return hits.isEmpty() ? -1 : hits.get(0);
    }
}
