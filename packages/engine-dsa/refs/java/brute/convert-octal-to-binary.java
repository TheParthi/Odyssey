class Solution {
    public String solve(String s) {
        long value = 0;
        for (int i = 0; i < s.length(); i++) value = value * 8 + (s.charAt(i) - '0');
        StringBuilder out = new StringBuilder();
        while (value > 0) {
            out.insert(0, value % 2);
            value = value / 2;
        }
        while (out.length() < 3 * s.length()) out.insert(0, '0');
        return out.toString();
    }
}
