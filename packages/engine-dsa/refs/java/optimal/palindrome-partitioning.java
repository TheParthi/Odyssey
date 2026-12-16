import java.util.*;

class Solution {
    private final List<String[]> out = new ArrayList<>();
    private final List<String> parts = new ArrayList<>();
    private String s;

    public String[][] solve(String s) {
        this.s = s;
        go(0);
        return out.toArray(new String[0][]);
    }

    private static boolean isPal(String t) {
        for (int i = 0, j = t.length() - 1; i < j; i++, j--) if (t.charAt(i) != t.charAt(j)) return false;
        return true;
    }

    private void go(int start) {
        if (start == s.length()) { out.add(parts.toArray(new String[0])); return; }
        for (int end = start + 1; end <= s.length(); end++) {
            String piece = s.substring(start, end);
            if (!isPal(piece)) continue;
            parts.add(piece);
            go(end);
            parts.remove(parts.size() - 1);
        }
    }
}
