import java.util.*;

class Solution {
    public String solve(String s, int[][] shift) {
        String t = s;
        for (int k = 0; k < shift.length; k++) {
            int dir = shift[k][0], amount = shift[k][1];
            for (int r = 0; r < amount; r++) {
                if (dir == 0) t = t.substring(1) + t.charAt(0);
                else t = t.charAt(t.length() - 1) + t.substring(0, t.length() - 1);
            }
        }
        return t;
    }
}
