import java.util.*;

class Solution {
    public int solve(String s) {
        Map<Integer, Integer> seen = new HashMap<>();
        seen.put(0, 1);
        int mask = 0;
        long count = 0;
        for (char ch : s.toCharArray()) {
            mask ^= 1 << (ch - 'a');
            count += seen.getOrDefault(mask, 0);
            for (int b = 0; b < 10; b++) count += seen.getOrDefault(mask ^ (1 << b), 0);
            seen.merge(mask, 1, Integer::sum);
        }
        return (int) count;
    }
}
