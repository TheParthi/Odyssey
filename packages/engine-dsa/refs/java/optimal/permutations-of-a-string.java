import java.util.*;

class Solution {
    private char[] chars;
    private boolean[] used;
    private List<String> out;

    public String[] solve(String s) {
        chars = s.toCharArray();
        Arrays.sort(chars);
        used = new boolean[chars.length];
        out = new ArrayList<>();
        build(new StringBuilder());
        return out.toArray(new String[0]);
    }

    private void build(StringBuilder path) {
        if (path.length() == chars.length) { out.add(path.toString()); return; }
        for (int i = 0; i < chars.length; i++) {
            if (used[i]) continue;
            if (i > 0 && chars[i] == chars[i - 1] && !used[i - 1]) continue;
            used[i] = true;
            path.append(chars[i]);
            build(path);
            path.deleteCharAt(path.length() - 1);
            used[i] = false;
        }
    }
}
