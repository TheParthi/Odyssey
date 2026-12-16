import java.util.*;

class Solution {
    public int solve(int[] nums) {
        Map<Integer, Integer> count = new LinkedHashMap<>();
        for (int v : nums) count.merge(v, 1, Integer::sum);
        int answer = -1;
        for (Map.Entry<Integer, Integer> e : count.entrySet()) if (e.getValue() == 1) answer = e.getKey();
        return answer;
    }
}
