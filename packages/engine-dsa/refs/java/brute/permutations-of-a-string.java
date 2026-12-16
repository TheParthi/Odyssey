import java.util.*;

class Solution {
    String s; boolean[] used; TreeSet<String> found = new TreeSet<>();
    void build(String path) {
        if (path.length() == s.length()) { found.add(path); return; }
        for (int i = 0; i < s.length(); i++) {
            if (!used[i]) { used[i] = true; build(path + s.charAt(i)); used[i] = false; }
        }
    }
    public String[] solve(String s) {
        this.s = s; used = new boolean[s.length()];
        build("");
        return found.toArray(new String[0]);
    }
}
