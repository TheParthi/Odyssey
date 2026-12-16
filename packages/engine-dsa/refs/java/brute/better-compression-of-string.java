import java.util.*;

class Solution {
    public String solve(String compressed) {
        StringBuilder out = new StringBuilder();
        int n = compressed.length();
        for (char ch = 'a'; ch <= 'z'; ch++) {
            long total = 0;
            int i = 0;
            while (i < n) {
                char letter = compressed.charAt(i);
                int j = i + 1;
                while (j < n && Character.isDigit(compressed.charAt(j))) {
                    j++;
                }
                if (letter == ch) {
                    total += Long.parseLong(compressed.substring(i + 1, j));
                }
                i = j;
            }
            if (total > 0) {
                out.append(ch).append(total);
            }
        }
        return out.toString();
    }
}
