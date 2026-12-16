import java.util.*;

class Solution {
    public int solve(int[] nums) {
        Map<Integer, Integer> freq = new HashMap<>(), howMany = new HashMap<>();
        for (int x : nums) freq.merge(x, 1, Integer::sum);
        for (int f : freq.values()) howMany.merge(f, 1, Integer::sum);
        for (int x : nums) if (howMany.get(freq.get(x)) == 1) return x;
        return -1;
    }
}
