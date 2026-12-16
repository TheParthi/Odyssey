class Solution {
    public String solve(String str, int pos, int len) {
        StringBuilder out = new StringBuilder();
        for (int i = pos; i < pos + len; i++) out.append(str.charAt(i));
        return out.toString();
    }
}
