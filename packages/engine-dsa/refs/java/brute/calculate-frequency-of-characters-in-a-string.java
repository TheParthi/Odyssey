import java.util.*;

class Solution {
    public String solve(String s) {
        List<String> parts = new ArrayList<>();
        for (int c = 0; c < 26; c++) {
            char letter = (char) (97 + c);
            int count = 0;
            for (int i = 0; i < s.length(); i++) {
                if (s.charAt(i) == letter) count++;
            }
            if (count > 0) parts.add("" + letter + count);
        }
        return String.join(" ", parts);
    }
}
