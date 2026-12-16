import java.util.*;

class Solution {
    char[] chars;
    boolean[] used;
    StringBuilder out = new StringBuilder();
    boolean place() {
        if (out.length() == chars.length) return true;
        for (int i = 0; i < chars.length; i++) {
            if (used[i] || (out.length() > 0 && chars[i] == out.charAt(out.length() - 1))) continue;
            if (i > 0 && chars[i] == chars[i - 1] && !used[i - 1]) continue;
            used[i] = true;
            out.append(chars[i]);
            if (place()) return true;
            out.setLength(out.length() - 1);
            used[i] = false;
        }
        return false;
    }
    public String solve(String s) {
        chars = s.toCharArray();
        Arrays.sort(chars);
        used = new boolean[chars.length];
        return place() ? out.toString() : "";
    }
}
