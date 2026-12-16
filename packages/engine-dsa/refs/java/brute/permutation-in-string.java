import java.util.*;

class Solution {
    public boolean solve(String s1, String s2) {
        int m = s1.length();
        char[] k = s1.toCharArray();
        Arrays.sort(k);
        String key = new String(k);
        for (int i = 0; i + m <= s2.length(); i++) {
            char[] w = s2.substring(i, i + m).toCharArray();
            Arrays.sort(w);
            if (new String(w).equals(key)) return true;
        }
        return false;
    }
}
