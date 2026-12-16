import java.util.*;

class Solution {
    public boolean solve(String word) {
        for (int i = 0; i < word.length(); i++) {
            String rest = word.substring(0, i) + word.substring(i + 1);
            Map<Character, Integer> count = new HashMap<>();
            for (char ch : rest.toCharArray()) count.merge(ch, 1, Integer::sum);
            if (new HashSet<>(count.values()).size() == 1) return true;
        }
        return false;
    }
}
