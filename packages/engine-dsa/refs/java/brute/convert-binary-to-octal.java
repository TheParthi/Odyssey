class Solution {
    public String solve(String s) {
        int value = 0;
        for (int i = 0; i < s.length(); i++) value = value * 2 + (s.charAt(i) - '0');
        if (value == 0) return "0";
        StringBuilder out = new StringBuilder();
        while (value > 0) {
            out.insert(0, value % 8);
            value = value / 8;
        }
        return out.toString();
    }
}
