import java.util.*;

class Solution {
    String pattern, s;
    boolean fits(List<String> pieces) {
        Map<Character, String> toWord = new HashMap<>();
        Map<String, Character> toLetter = new HashMap<>();
        for (int i = 0; i < pattern.length(); i++) {
            char c = pattern.charAt(i);
            String w = pieces.get(i);
            if (toWord.containsKey(c) && !toWord.get(c).equals(w)) return false;
            if (toLetter.containsKey(w) && toLetter.get(w) != c) return false;
            toWord.put(c, w); toLetter.put(w, c);
        }
        return true;
    }
    boolean cut(int start, List<String> pieces) {
        if (pieces.size() == pattern.length()) return start == s.length() && fits(pieces);
        for (int end = start + 1; end <= s.length(); end++) {
            pieces.add(s.substring(start, end));
            boolean found = cut(end, pieces);
            pieces.remove(pieces.size() - 1);
            if (found) return true;
        }
        return false;
    }
    public boolean solve(String pattern, String s) { this.pattern = pattern; this.s = s; return cut(0, new ArrayList<>()); }
}
