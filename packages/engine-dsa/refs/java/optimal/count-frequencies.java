import java.util.*;

class Solution {
    public int[][] solve(int[] nums) {
        Map<Integer, Integer> freq = new LinkedHashMap<>();
        for (int x : nums) freq.merge(x, 1, Integer::sum);
        int[][] out = new int[freq.size()][];
        int i = 0;
        for (Map.Entry<Integer, Integer> e : freq.entrySet()) out[i++] = new int[] { e.getKey(), e.getValue() };
        return out;
    }
}
