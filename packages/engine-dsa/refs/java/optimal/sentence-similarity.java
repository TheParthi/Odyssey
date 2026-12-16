import java.util.*;

class Solution {
    public boolean solve(String[] sentence1, String[] sentence2, String[][] similarPairs) {
        if (sentence1.length != sentence2.length) return false;
        Set<String> seen = new HashSet<>();
        for (String[] p : similarPairs) seen.add(p[0] + "#" + p[1]);
        for (int i = 0; i < sentence1.length; i++) {
            String a = sentence1[i], b = sentence2[i];
            if (a.equals(b)) continue;
            if (!seen.contains(a + "#" + b) && !seen.contains(b + "#" + a)) return false;
        }
        return true;
    }
}
