import java.util.*;

class Solution {
    public String solve(String compressed) {
        TreeMap<Character, Long> totals = new TreeMap<>();
        int i = 0, n = compressed.length();
        while (i < n) {
            char letter = compressed.charAt(i);
            int j = i + 1;
            long num = 0;
            while (j < n && Character.isDigit(compressed.charAt(j))) num = num * 10 + (compressed.charAt(j++) - '0');
            totals.merge(letter, num, Long::sum);
            i = j;
        }
        StringBuilder sb = new StringBuilder();
        for (Map.Entry<Character, Long> e : totals.entrySet()) sb.append(e.getKey()).append(e.getValue());
        return sb.toString();
    }
}
