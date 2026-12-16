import java.util.*;

class Solution {
    public boolean solve(String s) {
        int zeros = 0, ones = 0;
        for (int i = 0; i < s.length(); i++) if (s.charAt(i) == '0') zeros++; else ones++;
        int moves = Math.min(zeros, ones);
        return moves % 2 == 1;
    }
}
