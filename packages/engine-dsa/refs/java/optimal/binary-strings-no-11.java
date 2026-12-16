import java.util.*;

class Solution {
    private final List<String> out = new ArrayList<>();
    private int n;

    public String[] solve(int n) {
        this.n = n;
        build("");
        return out.toArray(new String[0]);
    }

    private void build(String s) {
        if (s.length() == n) { out.add(s); return; }
        build(s + "0");
        if (s.isEmpty() || s.charAt(s.length() - 1) == '0') build(s + "1");
    }
}
