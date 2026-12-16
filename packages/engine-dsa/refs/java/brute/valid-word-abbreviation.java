import java.util.*;

class Solution {
    public boolean solve(String word, String abbr) {
        StringBuilder pattern = new StringBuilder();
        int num = 0;
        for (int k = 0; k < abbr.length(); k++) {
            char c = abbr.charAt(k);
            if (c >= '0' && c <= '9') {
                if (num == 0 && c == '0') return false;
                num = num * 10 + (c - '0');
            } else {
                for (int r = 0; r < num; r++) pattern.append('?');
                num = 0;
                pattern.append(c);
            }
            if (pattern.length() + num > word.length()) return false;
        }
        for (int r = 0; r < num; r++) pattern.append('?');
        if (pattern.length() != word.length()) return false;
        for (int k = 0; k < word.length(); k++) {
            if (pattern.charAt(k) != '?' && pattern.charAt(k) != word.charAt(k)) return false;
        }
        return true;
    }
}
