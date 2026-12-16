import java.util.*;

class Solution {
    public int solve(String s) {
        Map<Character, Integer> freq = new LinkedHashMap<>();
        for (char ch : s.toCharArray()) freq.merge(ch, 1, Integer::sum);
        int total = 0;
        for (Map.Entry<Character, Integer> e : freq.entrySet()) {
            char c = e.getKey();
            int fc = e.getValue();
            char m = c >= 97 ? (char) (219 - c) : (char) (105 - c);
            int fm = freq.getOrDefault(m, 0);
            if (c < m || fm == 0) total += Math.abs(fc - fm);
        }
        return total;
    }
}
