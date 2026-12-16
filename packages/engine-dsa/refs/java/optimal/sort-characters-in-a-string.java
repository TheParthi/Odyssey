import java.util.*;

class Solution {
    public String solve(String s) {
        int[] count = new int[58];
        for (int i = 0; i < s.length(); i++) {
            int c = s.charAt(i) - 65;
            if ((c >= 0 && c < 26) || (c >= 32 && c < 58)) count[c]++;
        }
        StringBuilder out = new StringBuilder();
        for (int c = 0; c < 58; c++) for (int r = 0; r < count[c]; r++) out.append((char) (c + 65));
        return out.toString();
    }
}
