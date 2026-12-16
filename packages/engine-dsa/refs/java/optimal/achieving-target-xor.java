import java.util.*;

class Solution {
    public int solve(int[] nums, int target) {
        Map<Integer, Integer> most = new HashMap<>();
        most.put(0, 0);
        for (int x : nums) {
            Map<Integer, Integer> next = new HashMap<>(most);
            for (Map.Entry<Integer, Integer> e : most.entrySet()) {
                int joined = e.getKey() ^ x;
                int kept = e.getValue();
                if (next.getOrDefault(joined, -1) < kept + 1) next.put(joined, kept + 1);
            }
            most = next;
        }
        if (!most.containsKey(target)) return -1;
        return nums.length - most.get(target);
    }
}
