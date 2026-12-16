import java.util.*;

class Solution {
    private final List<Character> letters = new ArrayList<>();
    private final List<Long> counts = new ArrayList<>();
    private int g = 0;

    public Solution(String compressed) {
        int i = 0, n = compressed.length();
        while (i < n) {
            char ch = compressed.charAt(i++);
            long count = 0;
            while (i < n && Character.isDigit(compressed.charAt(i))) count = count * 10 + (compressed.charAt(i++) - '0');
            letters.add(ch);
            counts.add(count);
        }
    }

    public String next() {
        if (g >= letters.size()) return " ";
        char ch = letters.get(g);
        long c = counts.get(g) - 1;
        counts.set(g, c);
        if (c == 0) g++;
        return String.valueOf(ch);
    }

    public boolean hasNext() {
        return g < letters.size();
    }
}
