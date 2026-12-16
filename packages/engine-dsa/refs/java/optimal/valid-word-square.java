import java.util.*;

class Solution {
    public boolean solve(String[] words) {
        int n = words.length;
        for (int r = 0; r < n; r++) {
            String w = words[r];
            for (int c = 0; c < w.length(); c++) {
                if (c >= n || r >= words[c].length()) return false;
                if (w.charAt(c) != words[c].charAt(r)) return false;
            }
        }
        return true;
    }
}
