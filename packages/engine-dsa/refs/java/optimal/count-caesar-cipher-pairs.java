import java.util.*;

class Solution {
    public int solve(String[] words) {
        Map<String, Integer> seen = new HashMap<>();
        int count = 0;
        for (String w : words) {
            int d = w.charAt(0) - 'a';
            StringBuilder key = new StringBuilder();
            for (char c : w.toCharArray()) key.append((char) ((c - 'a' - d + 26) % 26 + 'a'));
            String k = key.toString();
            int before = seen.getOrDefault(k, 0);
            count += before;
            seen.put(k, before + 1);
        }
        return count;
    }
}
