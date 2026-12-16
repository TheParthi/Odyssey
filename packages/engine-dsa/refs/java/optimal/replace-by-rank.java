import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int[] sorted = nums.clone();
        Arrays.sort(sorted);
        Map<Integer, Integer> rank = new HashMap<>();
        for (int x : sorted) rank.putIfAbsent(x, rank.size() + 1);
        int[] out = new int[nums.length];
        for (int i = 0; i < nums.length; i++) out[i] = rank.get(nums[i]);
        return out;
    }
}
