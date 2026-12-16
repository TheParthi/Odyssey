import java.util.*;

class Solution {
    public int solve(String s) {
        String halves = "abcdefghijklm01234";
        int total = 0;
        for (int p = 0; p < halves.length(); p++) {
            char c = halves.charAt(p);
            char m = c >= 'a' ? (char) (219 - c) : (char) (105 - c);
            int fc = 0, fm = 0;
            for (int i = 0; i < s.length(); i++) {
                if (s.charAt(i) == c) fc++;
                if (s.charAt(i) == m) fm++;
            }
            total += Math.abs(fc - fm);
        }
        return total;
    }
}
