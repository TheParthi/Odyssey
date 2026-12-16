import java.util.*;

class Solution {
    public int solve(int[] nums) {
        Map<Integer, Integer> count = new HashMap<>();
        for (int x : nums) count.merge(x, 1, Integer::sum);
        int answer = nums[0];
        for (Map.Entry<Integer, Integer> e : count.entrySet())
            if (e.getValue() * 2 > nums.length) answer = e.getKey();
        return answer;
    }
}
