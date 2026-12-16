import java.util.*;

class Solution {
    private final List<String> out = new ArrayList<>();
    private int n;

    public String[] solve(int n) {
        this.n = n;
        go("", 0, 0);
        return out.toArray(new String[0]);
    }

    private void go(String s, int open, int close) {
        if (s.length() == 2 * n) { out.add(s); return; }
        if (open < n) go(s + "(", open + 1, close);
        if (close < open) go(s + ")", open, close + 1);
    }
}
