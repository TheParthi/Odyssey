import java.util.*;

class Solution {
    public boolean solve(String word, String abbr) {
        int i = 0, j = 0;
        while (i < word.length() && j < abbr.length()) {
            char c = abbr.charAt(j);
            if (c >= '0' && c <= '9') {
                if (c == '0') return false;
                long num = 0;
                while (j < abbr.length() && abbr.charAt(j) >= '0' && abbr.charAt(j) <= '9') {
                    num = Math.min(num * 10 + (abbr.charAt(j) - '0'), 1L << 40);
                    j++;
                }
                i = (int) Math.min((long) i + num, (long) word.length() + 1);
            } else {
                if (word.charAt(i) != c) return false;
                i++; j++;
            }
        }
        return i == word.length() && j == abbr.length();
    }
}
