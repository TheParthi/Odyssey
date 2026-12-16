class Solution {
    public String solve(String str, int pos, int len) {
        String out = "";
        for (int i = 0; i < str.length(); i++) if (i >= pos && i < pos + len) out += str.charAt(i);
        return out;
    }
}
