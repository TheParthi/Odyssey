import java.util.*;

class Solution {
    private final StringBuilder chars = new StringBuilder();
    private int pos = 0;

    public Solution(String compressed) {
        int i = 0;
        int n = compressed.length();
        while (i < n) {
            char ch = compressed.charAt(i);
            i++;
            long count = 0;
            while (i < n && Character.isDigit(compressed.charAt(i))) {
                count = count * 10 + (compressed.charAt(i) - '0');
                i++;
            }
            for (long r = 0; r < count; r++) {
                chars.append(ch);
            }
        }
    }

    public String next() {
        if (pos >= chars.length()) {
            return " ";
        }
        char ch = chars.charAt(pos);
        pos++;
        return String.valueOf(ch);
    }

    public boolean hasNext() {
        return pos < chars.length();
    }
}
