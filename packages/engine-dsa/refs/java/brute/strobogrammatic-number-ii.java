import java.util.*;

class Solution {
    int n; List<String> res = new ArrayList<>();
    char flip(char d) { return d == '6' ? '9' : d == '9' ? '6' : d; }
    void build(String cur) {
        if (cur.length() == n) {
            StringBuilder sb = new StringBuilder();
            for (int i = cur.length() - 1; i >= 0; i--) sb.append(flip(cur.charAt(i)));
            if (sb.toString().equals(cur)) res.add(cur);
            return;
        }
        String ds = cur.isEmpty() && n > 1 ? "1689" : "01689";
        for (char d : ds.toCharArray()) build(cur + d);
    }
    public String[] solve(int n) { this.n = n; build(""); return res.toArray(new String[0]); }
}
