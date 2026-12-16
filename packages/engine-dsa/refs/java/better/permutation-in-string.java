import java.util.*;

class Solution {
    public boolean solve(String s1, String s2) {
        int m = s1.length();
        Map<Character, Integer> need = new HashMap<>();
        for (int i = 0; i < m; i++) need.merge(s1.charAt(i), 1, Integer::sum);
        for (int i = 0; i + m <= s2.length(); i++) {
            Map<Character, Integer> rest = new HashMap<>(need);
            boolean ok = true;
            for (int j = i; j < i + m && ok; j++) {
                int left = rest.getOrDefault(s2.charAt(j), 0) - 1;
                rest.put(s2.charAt(j), left);
                ok = left >= 0;
            }
            if (ok) return true;
        }
        return false;
    }
}
