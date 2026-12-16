class Solution {
    public String solve(String s, String t) {
        int ones = 0;
        for (int i = 0; i < t.length(); i++) if (t.charAt(i) == '1') ones++;
        int zeros = t.length() - ones;
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '1' && zeros > 0) { zeros--; out.append('1'); }
            else if (c == '0' && ones > 0) { ones--; out.append('1'); }
            else if (c == '1') { ones--; out.append('0'); }
            else { zeros--; out.append('0'); }
        }
        return out.toString();
    }
}
