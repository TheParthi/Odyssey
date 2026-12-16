import java.util.*;

class Solution {
    public int solve(String s, String target) {
        Map<Character, Integer> freq = new HashMap<>();
        for (int i = 0; i < s.length(); i++) freq.merge(s.charAt(i), 1, Integer::sum);
        return freq.getOrDefault(target.charAt(0), 0);
    }
}
