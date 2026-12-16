import java.util.*;

class Solution {
    public int solve(String[] words) {
        Map<Integer, Integer> seen = new HashMap<>();
        long count = 0;
        for (String w : words) {
            int mask = 0;
            for (char ch : w.toCharArray()) mask ^= 1 << (ch - 'a');
            count += seen.getOrDefault(mask, 0);
            for (int b = 0; b < 26; b++) count += seen.getOrDefault(mask ^ (1 << b), 0);
            seen.merge(mask, 1, Integer::sum);
        }
        return (int) count;
    }
}
